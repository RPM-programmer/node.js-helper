const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const net = require("net");

// Проверка, свободен ли конкретный порт на компьютере
function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close();
      resolve(true);
    });
    server.listen(port, "127.0.0.1");
  });
}

// Чтение текущего значения PORT из .env
function getCurrentEnvPort(rootPath) {
  const envPath = path.join(rootPath, ".env");
  if (!fs.existsSync(envPath)) return null;

  const content = fs.readFileSync(envPath, "utf-8");
  const match = content.match(/^PORT\s*=\s*(\d+)/m);
  return match ? match[1] : null;
}

// Запись нового значения PORT в .env (или создание файла)
function setEnvPort(rootPath, newPort) {
  const envPath = path.join(rootPath, ".env");
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, `PORT=${newPort}\n`, "utf-8");
    return;
  }

  let content = fs.readFileSync(envPath, "utf-8");
  if (/^PORT\s*=.*$/m.test(content)) {
    content = content.replace(/^PORT\s*=.*$/m, `PORT=${newPort}`);
  } else {
    content = content.trimEnd() + `\nPORT=${newPort}\n`;
  }
  fs.writeFileSync(envPath, content, "utf-8");
}

function registerPortManager(context) {
  // 1. Кнопка выбора порта в нижней панели
  const statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100,
  );
  statusBarItem.command = "nodejs-helper.selectPort";
  statusBarItem.tooltip = "Нажмите, чтобы выбрать порт сервера в .env";
  context.subscriptions.push(statusBarItem);

  // 2. Кнопка открытия localhost в браузере
  const openBrowserItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    99,
  );
  openBrowserItem.text = "$(globe)";
  openBrowserItem.tooltip = "Открыть локальный сервер в браузере";
  openBrowserItem.command = "nodejs-helper.openBrowser";
  context.subscriptions.push(openBrowserItem);

  // Обновление кнопок в нижней панели
  function updateStatusBar() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders) {
      statusBarItem.hide();
      openBrowserItem.hide();
      return;
    }

    const currentPort = getCurrentEnvPort(folders[0].uri.fsPath);
    statusBarItem.text = currentPort
      ? `$(server) Порт: ${currentPort}`
      : `$(server) Выбрать порт`;
    statusBarItem.show();
    openBrowserItem.show();
  }

  // Команда открытия браузера
  const openBrowserCmd = vscode.commands.registerCommand(
    "nodejs-helper.openBrowser",
    () => {
      const folders = vscode.workspace.workspaceFolders;
      const port = folders
        ? getCurrentEnvPort(folders[0].uri.fsPath) || "3000"
        : "3000";
      vscode.env.openExternal(vscode.Uri.parse(`http://localhost:${port}`));
    },
  );

  // Команда выбора порта
  const selectPortCmd = vscode.commands.registerCommand(
    "nodejs-helper.selectPort",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      const candidatePorts = [3000, 3001, 4000, 5000, 5173, 8000, 8080];

      // Проверяем статус каждого популярного порта
      const items = await Promise.all(
        candidatePorts.map(async (port) => {
          const free = await isPortFree(port);
          return {
            label: `${free ? "🟢" : "🔴"} Порт ${port}`,
            description: free ? "Свободен" : "Занят другим приложением",
            port: String(port),
          };
        }),
      );

      // Пункт для ручного ввода любого порта
      items.unshift({
        label: "$(edit) Ввести свой номер порта...",
        description: "Указать любое число от 1 до 65535",
        port: "CUSTOM",
      });

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: "Выберите порт для вашего Node.js сервера:",
      });

      if (!selected) return;

      let chosenPort = selected.port;

      if (chosenPort === "CUSTOM") {
        const input = await vscode.window.showInputBox({
          prompt: "Введите номер порта (например: 4200)",
          placeHolder: "3000",
          validateInput: (val) => {
            const num = Number(val);
            if (!Number.isInteger(num) || num < 1 || num > 65535) {
              return "Введите корректный номер порта (от 1 до 65535)";
            }
            return null;
          },
        });
        if (!input) return;
        chosenPort = input;
      }

      setEnvPort(rootPath, chosenPort);
      updateStatusBar();
      vscode.window.showInformationMessage(
        `Порт сервера изменен на ${chosenPort} (записано в .env)`,
      );
    },
  );

  // Следим за изменениями .env, чтобы индикатор всегда показывал актуальный порт
  const envWatcher = vscode.workspace.createFileSystemWatcher("**/.env");
  envWatcher.onDidChange(updateStatusBar);
  envWatcher.onDidCreate(updateStatusBar);
  envWatcher.onDidDelete(updateStatusBar);

  updateStatusBar();
  context.subscriptions.push(openBrowserCmd, selectPortCmd, envWatcher);
}

module.exports = { registerPortManager };
