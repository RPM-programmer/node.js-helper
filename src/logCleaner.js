const vscode = require("vscode");

function registerLogCleaner(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.cleanLogs",
    async () => {
      const files = await vscode.workspace.findFiles(
        "**/*.js",
        "**/node_modules/**",
      );
      if (files.length === 0) {
        return vscode.window.showInformationMessage(
          "JS-файлы в проекте не найдены.",
        );
      }

      const matches = [];
      const logRegex = /^\s*console\.log\s*\(.*\);?\s*$/;

      for (const fileUri of files) {
        const doc = await vscode.workspace.openTextDocument(fileUri);
        for (let i = 0; i < doc.lineCount; i++) {
          const line = doc.lineAt(i);
          if (logRegex.test(line.text)) {
            matches.push({
              uri: fileUri,
              lineIndex: i,
              range: line.rangeIncludingLineBreak,
              text: line.text.trim(),
              relPath: vscode.workspace.asRelativePath(fileUri),
            });
          }
        }
      }

      if (matches.length === 0) {
        return vscode.window.showInformationMessage(
          "Забытых console.log не найдено!",
        );
      }

      const items = [
        {
          label: `$(trash) Удалить ВСЕ найденные console.log (${matches.length} шт.)`,
          description: "Очистить весь проект в один клик",
          action: "DELETE_ALL",
        },
        ...matches.map((m) => ({
          label: `$(debug-console) ${m.relPath}:${m.lineIndex + 1}`,
          description: m.text,
          action: "OPEN",
          match: m,
        })),
      ];

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: `Найдено ${matches.length} строк с console.log`,
      });

      if (!selected) return;

      if (selected.action === "DELETE_ALL") {
        const edit = new vscode.WorkspaceEdit();
        // Удаляем с конца файла к началу, чтобы не сбить нумерацию строк
        const sorted = [...matches].sort((a, b) => b.lineIndex - a.lineIndex);
        for (const m of sorted) {
          edit.delete(m.uri, m.range);
        }
        await vscode.workspace.applyEdit(edit);
        await vscode.workspace.saveAll();
        vscode.window.showInformationMessage(
          `Удалено ${matches.length} строк console.log!`,
        );
      } else if (selected.action === "OPEN") {
        const doc = await vscode.workspace.openTextDocument(selected.match.uri);
        const editor = await vscode.window.showTextDocument(doc);
        const pos = new vscode.Position(selected.match.lineIndex, 0);
        editor.selection = new vscode.Selection(pos, pos);
        editor.revealRange(new vscode.Range(pos, pos));
      }
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerLogCleaner };
