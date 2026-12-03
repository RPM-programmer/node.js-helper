const vscode = require("vscode");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

function registerNvmSwitcher(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.switchNodeVersion",
    async () => {
      exec("nvm list", async (err, stdout) => {
        if (err || !stdout) {
          return vscode.window.showWarningMessage(
            "NVM не найден на компьютере. Установите nvm-windows (для Windows) или nvm (для Mac/Linux).",
          );
        }

        // Извлекаем номера версий вида 20.11.0, 22.1.0, 24.0.0
        const versionMatches = stdout.match(/\d+\.\d+\.\d+/g);
        if (!versionMatches || versionMatches.length === 0) {
          return vscode.window.showInformationMessage(
            "Установленные версии Node.js в NVM не найдены.",
          );
        }

        const uniqueVersions = Array.from(new Set(versionMatches));
        const items = uniqueVersions.map((ver) => ({
          label: `$(versions) Node.js v${ver}`,
          description: `Переключиться на v${ver} и обновить .nvmrc`,
          version: ver,
        }));

        const selected = await vscode.window.showQuickPick(items, {
          placeHolder: `Текущая версия в VS Code: ${process.version}. Выберите нужную:`,
        });

        if (!selected) return;

        // Записываем .nvmrc в корень проекта
        const folders = vscode.workspace.workspaceFolders;
        if (folders) {
          const nvmrcPath = path.join(folders[0].uri.fsPath, ".nvmrc");
          fs.writeFileSync(nvmrcPath, `${selected.version}\n`, "utf-8");
        }

        const terminal = vscode.window.createTerminal("NVM Switch");
        terminal.show();
        terminal.sendText(`nvm use ${selected.version}`);

        vscode.window.showInformationMessage(
          `Команда "nvm use ${selected.version}" отправлена, файл .nvmrc обновлен!`,
        );
      });
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerNvmSwitcher };
