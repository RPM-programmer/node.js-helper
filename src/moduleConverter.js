const vscode = require("vscode");

function convertToEsm(code) {
  return (
    code
      // const { a, b } = require('pkg') -> import { a, b } from 'pkg'
      .replace(
        /^(const|let|var)\s+(\{[^}]+\})\s*=\s*require\s*\(\s*(['"`][^'"`]+['"`])\s*\)\s*;?/gm,
        "import $2 from $3;",
      )
      // const x = require('pkg') -> import x from 'pkg'
      .replace(
        /^(const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*require\s*\(\s*(['"`][^'"`]+['"`])\s*\)\s*;?/gm,
        "import $2 from $3;",
      )
      // module.exports = x -> export default x
      .replace(/^module\.exports\s*=\s*/gm, "export default ")
      // exports.foo = -> export const foo =
      .replace(/^exports\.([a-zA-Z0-9_$]+)\s*=\s*/gm, "export const $1 = ")
  );
}

function convertToCjs(code) {
  return (
    code
      // import { a, b } from 'pkg' -> const { a, b } = require('pkg')
      .replace(
        /^import\s+(\{[^}]+\})\s+from\s+(['"`][^'"`]+['"`])\s*;?/gm,
        "const $1 = require($2);",
      )
      // import x from 'pkg' -> const x = require('pkg')
      .replace(
        /^import\s+([a-zA-Z0-9_$]+)\s+from\s+(['"`][^'"`]+['"`])\s*;?/gm,
        "const $1 = require($2);",
      )
      // export default -> module.exports =
      .replace(/^export\s+default\s+/gm, "module.exports = ")
      // export const/function/class foo -> exports.foo =
      .replace(
        /^export\s+(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*/gm,
        "exports.$1 = ",
      )
  );
}

function registerModuleConverter(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.convertModules",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return vscode.window.showWarningMessage(
          "Откройте JS-файл для конвертации!",
        );
      }

      const direction = await vscode.window.showQuickPick(
        [
          {
            label: "$(arrow-right) CommonJS (require) → ES Modules (import)",
            value: "toEsm",
          },
          {
            label: "$(arrow-left) ES Modules (import) → CommonJS (require)",
            value: "toCjs",
          },
        ],
        { placeHolder: "Выберите направление конвертации текущего файла:" },
      );

      if (!direction) return;

      const doc = editor.document;
      const originalText = doc.getText();
      const convertedText =
        direction.value === "toEsm"
          ? convertToEsm(originalText)
          : convertToCjs(originalText);

      if (originalText === convertedText) {
        return vscode.window.showInformationMessage(
          "Подходящих конструкций для замены не найдено.",
        );
      }

      const fullRange = new vscode.Range(
        doc.positionAt(0),
        doc.positionAt(originalText.length),
      );

      await editor.edit((editBuilder) => {
        editBuilder.replace(fullRange, convertedText);
      });

      vscode.window.showInformationMessage(
        "Синтаксис модулей успешно обновлен!",
      );
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerModuleConverter };
