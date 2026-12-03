const vscode = require("vscode");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

function registerSecurityAudit(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.securityAudit",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      if (!fs.existsSync(path.join(rootPath, "package.json"))) {
        return vscode.window.showWarningMessage("Файл package.json не найден.");
      }

      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Node.js Helper: Проверка уязвимостей (npm audit)...",
          cancellable: false,
        },
        () => {
          return new Promise((resolve) => {
            exec("npm audit --json", { cwd: rootPath }, async (err, stdout) => {
              resolve();

              if (!stdout) {
                return vscode.window.showErrorMessage(
                  "Не удалось выполнить npm audit. Проверьте наличие package-lock.json.",
                );
              }

              let auditData;
              try {
                auditData = JSON.parse(stdout);
              } catch (e) {
                return vscode.window.showErrorMessage(
                  "Ошибка разбора отчета npm audit.",
                );
              }

              const meta =
                auditData.metadata && auditData.metadata.vulnerabilities;
              if (!meta || meta.total === 0) {
                return vscode.window.showInformationMessage(
                  "Уязвимостей в зависимостях не обнаружено!",
                );
              }

              const summary = `Найдено уязвимостей: ${meta.total} (Критич.: ${meta.critical || 0}, Высок.: ${meta.high || 0}, Средн.: ${meta.moderate || 0})`;
              const action = await vscode.window.showWarningMessage(
                `${summary}`,
                "Исправить автоматически (npm audit fix)",
              );

              if (action === "Исправить автоматически (npm audit fix)") {
                const terminal = vscode.window.createTerminal(
                  "Node.js Security Fix",
                );
                terminal.show();
                terminal.sendText("npm audit fix");
              }
            });
          });
        },
      );
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerSecurityAudit };
