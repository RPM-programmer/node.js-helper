const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

// Вспомогательная функция для чтения ключей и значений из .env файла
function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, "utf-8");
  const result = {};

  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) return;
    const eqIndex = trimmed.indexOf("=");
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    result[key] = val;
  });

  return result;
}

function registerEnvHelper(context) {
  // 1. Показ значения переменной при наведении на process.env.ИМЯ в коде
  const hoverProvider = vscode.languages.registerHoverProvider(
    ["javascript", "typescript"],
    {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(
          position,
          /process\.env\.[A-Z0-9_]+/i,
        );
        if (!range) return;

        const fullMatch = document.getText(range);
        const varName = fullMatch.replace("process.env.", "");

        const folders = vscode.workspace.workspaceFolders;
        if (!folders) return;

        const envPath = path.join(folders[0].uri.fsPath, ".env");
        const envData = parseEnvFile(envPath);

        if (!envData) {
          return new vscode.Hover("Файл `.env` не найден в корне проекта.");
        }

        if (Object.prototype.hasOwnProperty.call(envData, varName)) {
          const value = envData[varName] || "(пустое значение)";
          return new vscode.Hover(`**Значение из .env:** \`${value}\``);
        } else {
          return new vscode.Hover(
            `Переменная \`${varName}\` отсутствует в файле \`.env\``,
          );
        }
      },
    },
  );

  // 2. Команда сверки .env и .env.example (показывает, что есть, а чего не хватает)
  const checkEnvCmd = vscode.commands.registerCommand(
    "nodejs-helper.checkEnv",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      const envPath = path.join(rootPath, ".env");
      const examplePath = path.join(rootPath, ".env.example");

      const envData = parseEnvFile(envPath);
      const exampleData = parseEnvFile(examplePath);

      if (!envData && !exampleData) {
        return vscode.window.showWarningMessage(
          "В проекте не найдены ни .env, ни .env.example.",
        );
      }

      const envKeys = envData ? Object.keys(envData) : [];
      const exampleKeys = exampleData ? Object.keys(exampleData) : [];

      // Находим расхождения
      const missingInEnv = exampleKeys.filter((k) => !envKeys.includes(k));
      const missingInExample = envKeys.filter((k) => !exampleKeys.includes(k));

      if (missingInEnv.length === 0 && missingInExample.length === 0) {
        return vscode.window.showInformationMessage(
          `.env и .env.example полностью синхронизированы (${envKeys.length} перем.).`,
        );
      }

      // Формируем отчет
      let report = [];
      if (missingInEnv.length > 0)
        report.push(`В .env не хватает: ${missingInEnv.join(", ")}`);
      if (missingInExample.length > 0)
        report.push(
          `В .env.example не хватает: ${missingInExample.join(", ")}`,
        );

      const action = await vscode.window.showWarningMessage(
        `Расхождения в .env: ${report.join(" | ")}`,
        "Дописать недостающие ключи",
      );

      // Автоматически добавляем недостающие ключи в оба файла
      if (action === "Дописать недостающие ключи") {
        if (missingInEnv.length > 0) {
          const toAdd =
            "\n" + missingInEnv.map((k) => `${k}=`).join("\n") + "\n";
          fs.appendFileSync(envPath, toAdd, "utf-8");
        }
        if (missingInExample.length > 0) {
          const toAdd =
            "\n" + missingInExample.map((k) => `${k}=`).join("\n") + "\n";
          fs.appendFileSync(examplePath, toAdd, "utf-8");
        }
        vscode.window.showInformationMessage(
          "Недостающие переменные добавлены!",
        );
      }
    },
  );

  context.subscriptions.push(hoverProvider, checkEnvCmd);
}

module.exports = { registerEnvHelper };
