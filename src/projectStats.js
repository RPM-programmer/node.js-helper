const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function registerProjectStats(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.projectStats",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте папку проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;
      const files = await vscode.workspace.findFiles(
        "**/*.{js,ts,json}",
        "{**/node_modules/**,**/.git/**,**/package-lock.json}",
      );

      let totalLines = 0;
      let cleanCodeLines = 0;
      let routeCount = 0;

      for (const fileUri of files) {
        const content = fs.readFileSync(fileUri.fsPath, "utf-8");
        const lines = content.split(/\r?\n/);
        totalLines += lines.length;

        for (const line of lines) {
          const trimmed = line.trim();
          if (
            trimmed &&
            !trimmed.startsWith("//") &&
            !trimmed.startsWith("/*") &&
            !trimmed.startsWith("*")
          ) {
            cleanCodeLines++;
          }
        }

        if (fileUri.fsPath.endsWith(".js") || fileUri.fsPath.endsWith(".ts")) {
          const matches = content.match(
            /\b(?:app|router)\.(?:get|post|put|delete|patch)\s*\(/gi,
          );
          if (matches) routeCount += matches.length;
        }
      }

      let depsCount = 0;
      let devDepsCount = 0;
      const pkgPath = path.join(rootPath, "package.json");
      if (fs.existsSync(pkgPath)) {
        try {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
          depsCount = Object.keys(pkg.dependencies || {}).length;
          devDepsCount = Object.keys(pkg.devDependencies || {}).length;
        } catch (e) {}
      }

      const report = [
        `Статистика проекта "${path.basename(rootPath)}":`,
        `- Файлов кода: ${files.length}`,
        `- Чистых строк кода: ${cleanCodeLines} (всего с пустыми: ${totalLines})`,
        `- Найдено API-роутов: ${routeCount}`,
        `- Зависимости: ${depsCount} основных + ${devDepsCount} dev`,
      ].join("\n");

      vscode.window.showInformationMessage(report, { modal: true });
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerProjectStats };
