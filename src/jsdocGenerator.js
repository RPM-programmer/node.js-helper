const vscode = require("vscode");

function inferType(value) {
  if (value === null) return "any";
  if (Array.isArray(value)) {
    return value.length > 0 ? `${inferType(value[0])}[]` : "any[]";
  }
  return typeof value;
}

function generateJsDocFromObject(obj, typeName = "ApiResponse") {
  const lines = ["/**", ` * @typedef {Object} ${typeName}`];

  for (const [key, val] of Object.entries(obj)) {
    const type = inferType(val);
    lines.push(` * @property {${type}} ${key}`);
  }

  lines.push(" */");
  return lines.join("\n");
}

function registerJsdocGenerator(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.jsonToJsdoc",
    async () => {
      const editor = vscode.window.activeTextEditor;
      let rawJson = "";

      if (editor && !editor.selection.isEmpty) {
        rawJson = editor.document.getText(editor.selection);
      } else {
        rawJson = await vscode.env.clipboard.readText();
      }

      if (!rawJson || !rawJson.trim()) {
        return vscode.window.showWarningMessage(
          "Выделите JSON в коде или скопируйте его в буфер обмена!",
        );
      }

      let parsed;
      try {
        parsed = JSON.parse(rawJson);
      } catch (e) {
        return vscode.window.showErrorMessage(
          "Некорректный JSON. Проверьте кавычки и запятые.",
        );
      }

      const typeName = await vscode.window.showInputBox({
        prompt: "Введите название типа для JSDoc",
        value: "CustomData",
      });
      if (!typeName) return;

      const targetObj = Array.isArray(parsed) ? parsed[0] || {} : parsed;
      const jsdoc = generateJsDocFromObject(targetObj, typeName);

      if (editor) {
        await editor.edit((editBuilder) => {
          const insertPos = editor.selection.isEmpty
            ? editor.selection.active
            : editor.selection.start;
          editBuilder.insert(insertPos, jsdoc + "\n");
        });
        vscode.window.showInformationMessage(
          `JSDoc @typedef {${typeName}} вставлен!`,
        );
      } else {
        await vscode.env.clipboard.writeText(jsdoc);
        vscode.window.showInformationMessage(
          "JSDoc скопирован в буфер обмена!",
        );
      }
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerJsdocGenerator };
