const vscode = require("vscode");

const HTTP_STATUSES = [
  {
    code: 200,
    title: "200 OK",
    desc: "Успешный запрос (стандартный ответ для GET/PUT)",
  },
  {
    code: 201,
    title: "201 Created",
    desc: "Ресурс успешно создан (используйте после POST)",
  },
  {
    code: 204,
    title: "204 No Content",
    desc: "Успешно выполнено, тело ответа пустое (часто для DELETE)",
  },
  {
    code: 400,
    title: "400 Bad Request",
    desc: "Некорректные данные или синтаксис в запросе клиента",
  },
  {
    code: 401,
    title: "401 Unauthorized",
    desc: "Требуется авторизация (нет токена или он неверный)",
  },
  {
    code: 403,
    title: "403 Forbidden",
    desc: "Доступ запрещен (авторизован, но не хватает прав)",
  },
  {
    code: 404,
    title: "404 Not Found",
    desc: "Запрашиваемый ресурс или маршрут не найден",
  },
  {
    code: 409,
    title: "409 Conflict",
    desc: "Конфликт данных (например, такой email уже занят)",
  },
  {
    code: 422,
    title: "422 Unprocessable Entity",
    desc: "Ошибка валидации полей формы или JSON",
  },
  {
    code: 429,
    title: "429 Too Many Requests",
    desc: "Слишком много запросов (сработал Rate Limit)",
  },
  {
    code: 500,
    title: "500 Internal Server Error",
    desc: "Внутренняя непредвиденная ошибка сервера",
  },
  {
    code: 502,
    title: "502 Bad Gateway",
    desc: "Ошибка шлюза или внешнего прокси-сервера",
  },
  {
    code: 503,
    title: "503 Service Unavailable",
    desc: "Сервер временно перегружен или на обслуживании",
  },
];

function registerHttpStatusHelper(context) {
  // 1. Команда выбора и вставки статуса в редактор
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.httpStatuses",
    async () => {
      const items = HTTP_STATUSES.map((s) => ({
        label: `$(globe) ${s.title}`,
        description: s.desc,
        code: s.code,
      }));

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder:
          "Начните вводить код или описание (например: создан, токен, 404)...",
      });

      if (!selected) return;

      const editor = vscode.window.activeTextEditor;
      if (editor) {
        await editor.edit((editBuilder) => {
          editBuilder.insert(
            editor.selection.active,
            `res.status(${selected.code})`,
          );
        });
      } else {
        await vscode.env.clipboard.writeText(String(selected.code));
        vscode.window.showInformationMessage(
          `Код ${selected.code} скопирован в буфер обмена!`,
        );
      }
    },
  );

  // 2. Подсказка при наведении на res.status(XXX) в коде
  const hoverProvider = vscode.languages.registerHoverProvider(
    ["javascript", "typescript"],
    {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(
          position,
          /status\s*\(\s*\d{3}\s*\)/,
        );
        if (!range) return;

        const text = document.getText(range);
        const codeMatch = text.match(/\d{3}/);
        if (!codeMatch) return;

        const code = Number(codeMatch[0]);
        const found = HTTP_STATUSES.find((s) => s.code === code);
        if (!found) return;

        return new vscode.Hover(`**HTTP ${found.title}**\n\n${found.desc}`);
      },
    },
  );

  context.subscriptions.push(cmd, hoverProvider);
}

module.exports = { registerHttpStatusHelper };
