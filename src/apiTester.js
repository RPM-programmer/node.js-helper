const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

// Читаем актуальный порт из .env (или берем 3000 по умолчанию)
function getProjectPort() {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders) return "3000";

  const envPath = path.join(folders[0].uri.fsPath, ".env");
  if (!fs.existsSync(envPath)) return "3000";

  const content = fs.readFileSync(envPath, "utf-8");
  const match = content.match(/^PORT\s*=\s*(\d+)/m);
  return match ? match[1] : "3000";
}

function registerApiTester(context) {
  // 1. Провайдер кнопок над роутами (CodeLens)
  const codeLensProvider = vscode.languages.registerCodeLensProvider(
    "javascript",
    {
      provideCodeLenses(document) {
        const lenses = [];
        const text = document.getText();
        // Ищем конструкции app.get('/path') или router.post("/path")
        const routeRegex =
          /\b(?:app|router)\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/gi;

        let match;
        while ((match = routeRegex.exec(text)) !== null) {
          const method = match[1].toUpperCase();
          const routePath = match[2];
          const pos = document.positionAt(match.index);
          const range = new vscode.Range(pos, pos);

          lenses.push(
            new vscode.CodeLens(range, {
              title: `$(play) Тестировать ${method} ${routePath}`,
              tooltip: `Отправить ${method}-запрос на http://localhost:${getProjectPort()}${routePath}`,
              command: "nodejs-helper.testRoute",
              arguments: [method, routePath],
            }),
          );
        }

        return lenses;
      },
    },
  );

  // 2. Команда отправки самого запроса
  const testRouteCmd = vscode.commands.registerCommand(
    "nodejs-helper.testRoute",
    async (method, routePath) => {
      const port = getProjectPort();
      const url = `http://localhost:${port}${routePath}`;
      let body = undefined;

      // Для POST/PUT/PATCH предлагаем ввести JSON-тело запроса
      if (["POST", "PUT", "PATCH"].includes(method)) {
        const inputBody = await vscode.window.showInputBox({
          prompt: `Введите JSON-тело для ${method} ${url} (или оставьте пустым)`,
          placeHolder: '{"name": "Test"}',
          value: "{}",
        });
        if (inputBody === undefined) return; // Нажали Esc
        if (inputBody.trim() !== "") body = inputBody;
      }

      try {
        const options = {
          method,
          headers: { "Content-Type": "application/json" },
        };
        if (body) options.body = body;

        const response = await fetch(url, options);
        const rawText = await response.text();

        // Пробуем красиво отформатировать JSON, если сервер вернул JSON
        let formattedBody = rawText;
        try {
          formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch (e) {
          // Оставляем как обычный текст
        }

        // Открываем ответ сервера в новой аккуратной вкладке
        const resultContent = `// Ответ от ${method} ${url}\n// Статус: ${response.status} ${response.statusText}\n\n${formattedBody}`;
        const doc = await vscode.workspace.openTextDocument({
          content: resultContent,
          language: "json",
        });
        await vscode.window.showTextDocument(doc, vscode.ViewColumn.Beside);
      } catch (err) {
        vscode.window.showErrorMessage(
          `Сервер на порту ${port} не отвечает. Убедитесь, что он запущен! (${err.message})`,
        );
      }
    },
  );

  context.subscriptions.push(codeLensProvider, testRouteCmd);
}

module.exports = { registerApiTester };
