const vscode = require("vscode");
const crypto = require("crypto");

function registerSecretGenerator(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.generateSecret",
    async () => {
      const options = [
        {
          label: "$(key) JWT Secret (64 байта, Hex)",
          description: "Надежный ключ для подписи JWT-токенов",
          generate: () => crypto.randomBytes(64).toString("hex"),
        },
        {
          label: "$(lock) API Key / Token (32 байта, Base64URL)",
          description: "Безопасный токен без спецсимволов для URL и заголовков",
          generate: () => crypto.randomBytes(32).toString("base64url"),
        },
        {
          label: "$(symbol-number) UUID v4",
          description:
            "Уникальный идентификатор формата xxxxxxxx-xxxx-4xxx-...",
          generate: () => crypto.randomUUID(),
        },
        {
          label: "$(shield) Случайный пароль (20 символов)",
          description: "Сложный пароль для базы данных или админки",
          generate: () => {
            const chars =
              "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
            const bytes = crypto.randomBytes(20);
            return Array.from(bytes, (b) => chars[b % chars.length]).join("");
          },
        },
      ];

      const selected = await vscode.window.showQuickPick(options, {
        placeHolder: "Выберите тип секрета для генерации:",
      });

      if (!selected) return;

      const secretValue = selected.generate();
      const editor = vscode.window.activeTextEditor;

      if (editor) {
        await editor.edit((editBuilder) => {
          editBuilder.insert(editor.selection.active, secretValue);
        });
        vscode.window.showInformationMessage(
          "Секретный ключ вставлен в редактор!",
        );
      } else {
        await vscode.env.clipboard.writeText(secretValue);
        vscode.window.showInformationMessage(
          "Секретный ключ скопирован в буфер обмена!",
        );
      }
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerSecretGenerator };
