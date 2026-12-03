const vscode = require("vscode");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

function registerDepsChecker(context) {
  const checkDepsCmd = vscode.commands.registerCommand(
    "nodejs-helper.checkDeps",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      const pkgPath = path.join(rootPath, "package.json");

      if (!fs.existsSync(pkgPath)) {
        return vscode.window.showWarningMessage(
          "Файл package.json не найден в корне проекта.",
        );
      }

      // Показываем индикатор загрузки в углу экрана, пока npm проверяет реестр
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Node.js Helper: Сканирование зависимостей на обновления...",
          cancellable: false,
        },
        () => {
          return new Promise((resolve) => {
            // npm outdated --json возвращает код 1, если найдены устаревшие пакеты, поэтому обрабатываем stdout даже при err
            exec(
              "npm outdated --json",
              { cwd: rootPath },
              async (err, stdout) => {
                resolve();

                if (!stdout || stdout.trim() === "" || stdout.trim() === "{}") {
                  return vscode.window.showInformationMessage(
                    "Все зависимости в package.json актуальны!",
                  );
                }

                let outdated;
                try {
                  outdated = JSON.parse(stdout);
                } catch (parseErr) {
                  return vscode.window.showErrorMessage(
                    "Ошибка при чтении ответа от npm.",
                  );
                }

                const packages = Object.keys(outdated);
                if (packages.length === 0) {
                  return vscode.window.showInformationMessage(
                    "Все зависимости в package.json актуальны!",
                  );
                }

                // Формируем список для выбора
                const items = packages.map((pkgName) => {
                  const info = outdated[pkgName];
                  return {
                    label: `$(package) ${pkgName}`,
                    description: `${info.current} → ${info.latest}`,
                    detail: `Рекомендуемая (wanted): ${info.wanted} | Тип: ${info.type || "dependencies"}`,
                    pkgName: pkgName,
                    latestVersion: info.latest,
                  };
                });

                // Добавляем кнопку обновления всех пакетов сразу
                items.unshift({
                  label:
                    "$(cloud-download) Обновить ВСЕ пакеты до последних версий",
                  description: `Всего устарело: ${packages.length}`,
                  pkgName: "ALL",
                });

                const selected = await vscode.window.showQuickPick(items, {
                  placeHolder: `Найдено устаревших пакетов: ${packages.length}. Выберите для обновления:`,
                });

                if (!selected) return;

                const terminal = vscode.window.createTerminal(
                  "Node.js Helper Update",
                );
                terminal.show();

                if (selected.pkgName === "ALL") {
                  const installList = packages
                    .map((p) => `${p}@latest`)
                    .join(" ");
                  terminal.sendText(`npm install ${installList}`);
                } else {
                  terminal.sendText(`npm install ${selected.pkgName}@latest`);
                }
              },
            );
          });
        },
      );
    },
  );

  context.subscriptions.push(checkDepsCmd);
}

module.exports = { registerDepsChecker };
