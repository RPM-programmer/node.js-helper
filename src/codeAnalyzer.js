const vscode = require("vscode");
const { ESLint } = require("eslint");

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: [
    {
      languageOptions: {
        ecmaVersion: "latest",
        sourceType: "commonjs",
        globals: {
          require: "readonly",
          module: "readonly",
          exports: "readonly",
          __dirname: "readonly",
          __filename: "readonly",
          process: "readonly",
          console: "readonly",
          Buffer: "readonly",
          setTimeout: "readonly",
          setInterval: "readonly",
          clearTimeout: "readonly",
          clearInterval: "readonly",
          fetch: "readonly",
        },
      },
      rules: {
        "no-unused-vars": [
          "warn",
          { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
        ],
        "no-undef": "error",
        "no-unreachable": "error",
        "no-constant-condition": "warn",
        "no-dupe-keys": "error",
      },
    },
  ],
});

function registerCodeAnalyzer(context) {
  const diagnosticCollection = vscode.languages.createDiagnosticCollection(
    "nodejs-helper-linter",
  );
  context.subscriptions.push(diagnosticCollection);

  let timeoutId = null;

  async function analyzeDocument(document) {
    if (document.languageId !== "javascript" || document.uri.scheme !== "file")
      return;

    try {
      const text = document.getText();
      const results = await eslint.lintText(text, {
        filePath: document.fileName,
      });
      const diagnostics = [];

      for (const result of results) {
        for (const msg of result.messages) {
          const line = Math.max(0, msg.line - 1);
          const col = Math.max(0, msg.column - 1);
          const endLine = msg.endLine ? Math.max(0, msg.endLine - 1) : line;
          const endCol = msg.endColumn
            ? Math.max(0, msg.endColumn - 1)
            : col + 1;

          const range = new vscode.Range(line, col, endLine, endCol);
          const severity =
            msg.severity === 2
              ? vscode.DiagnosticSeverity.Error
              : vscode.DiagnosticSeverity.Warning;

          const diagnostic = new vscode.Diagnostic(
            range,
            `[Node.js Helper] ${msg.message}`,
            severity,
          );
          diagnostic.code = msg.ruleId;
          diagnostic.source = "Node.js Helper";
          diagnostics.push(diagnostic);
        }
      }

      diagnosticCollection.set(document.uri, diagnostics);
    } catch (err) {
      // Игнорируем промежуточные синтаксические ошибки во время набора
    }
  }

  function triggerAnalysis(document) {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => analyzeDocument(document), 400);
  }

  // Провайдер лампочки Quick Fix для неиспользуемых переменных
  const quickFixProvider = vscode.languages.registerCodeActionsProvider(
    "javascript",
    {
      provideCodeActions(document, range, context) {
        const actions = [];

        for (const diag of context.diagnostics) {
          if (
            diag.source === "Node.js Helper" &&
            diag.code === "no-unused-vars"
          ) {
            // Действие 1: Добавить префикс _
            const prefixAction = new vscode.CodeAction(
              "Игнорировать переменную (добавить _)",
              vscode.CodeActionKind.QuickFix,
            );
            prefixAction.edit = new vscode.WorkspaceEdit();
            prefixAction.edit.insert(document.uri, diag.range.start, "_");
            prefixAction.diagnostics = [diag];
            actions.push(prefixAction);

            // Действие 2: Удалить всю строку
            const deleteAction = new vscode.CodeAction(
              "Удалить строку с неиспользуемой переменной",
              vscode.CodeActionKind.QuickFix,
            );
            deleteAction.edit = new vscode.WorkspaceEdit();
            const lineRange = document.lineAt(
              diag.range.start.line,
            ).rangeIncludingLineBreak;
            deleteAction.edit.delete(document.uri, lineRange);
            deleteAction.diagnostics = [diag];
            actions.push(deleteAction);
          }
        }

        return actions;
      },
    },
  );

  if (vscode.window.activeTextEditor) {
    analyzeDocument(vscode.window.activeTextEditor.document);
  }

  context.subscriptions.push(
    quickFixProvider,
    vscode.workspace.onDidOpenTextDocument(analyzeDocument),
    vscode.workspace.onDidChangeTextDocument((e) =>
      triggerAnalysis(e.document),
    ),
    vscode.workspace.onDidCloseTextDocument((doc) =>
      diagnosticCollection.delete(doc.uri),
    ),
  );
}

module.exports = { registerCodeAnalyzer };
