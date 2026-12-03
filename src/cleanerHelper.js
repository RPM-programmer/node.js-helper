const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function getFolderSize(dirPath) {
  let totalSize = 0;
  if (!fs.existsSync(dirPath)) return 0;

  const files = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const file of files) {
    const fullPath = path.join(dirPath, file.name);
    try {
      if (file.isDirectory()) {
        totalSize += getFolderSize(fullPath);
      } else {
        totalSize += fs.statSync(fullPath).size;
      }
    } catch (e) {
      // Игнорируем системные ссылки или заблокированные файлы
    }
  }
  return totalSize;
}

function registerCleanerHelper(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.cleanModules",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      const modulesPath = path.join(rootPath, "node_modules");
      const lockPath = path.join(rootPath, "package-lock.json");

      let sizeText = "папка отсутствует";
      if (fs.existsSync(modulesPath)) {
        const bytes = getFolderSize(modulesPath);
        const mb = (bytes / (1024 * 1024)).toFixed(1);
        sizeText = `${mb} МБ`;
      }

      const action = await vscode.window.showQuickPick(
        [
          {
            label: `$(sync) Чистая переустановка (удалить node_modules [${sizeText}] и запустить npm install)`,
            value: "REINSTALL",
          },
          {
            label: `$(trash) Только удалить node_modules (${sizeText}) для освобождения места`,
            value: "DELETE_ONLY",
          },
          {
            label:
              "$(flame) Очистить глобальный кэш npm (npm cache clean --force)",
            value: "CLEAR_CACHE",
          },
        ],
        {
          placeHolder: `Текущий вес node_modules: ${sizeText}. Выберите действие:`,
        },
      );

      if (!action) return;

      if (action.value === "DELETE_ONLY" || action.value === "REINSTALL") {
        await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: "Удаление node_modules...",
          },
          async () => {
            if (fs.existsSync(modulesPath)) {
              fs.rmSync(modulesPath, { recursive: true, force: true });
            }
            if (action.value === "REINSTALL" && fs.existsSync(lockPath)) {
              fs.rmSync(lockPath, { force: true });
            }
          },
        );

        if (action.value === "DELETE_ONLY") {
          vscode.window.showInformationMessage(
            "Папка node_modules успешно удалена!",
          );
        } else {
          const terminal = vscode.window.createTerminal(
            "Node.js Clean Install",
          );
          terminal.show();
          terminal.sendText("npm install");
        }
      } else if (action.value === "CLEAR_CACHE") {
        const terminal = vscode.window.createTerminal("NPM Cache Clean");
        terminal.show();
        terminal.sendText("npm cache clean --force");
      }
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerCleanerHelper };
