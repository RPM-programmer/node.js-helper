const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function registerCrudGenerator(context) {
  const createCrudCmd = vscode.commands.registerCommand(
    "nodejs-helper.createCrud",
    async (uri) => {
      let targetDir;

      if (uri && uri.fsPath) {
        targetDir = fs.statSync(uri.fsPath).isDirectory()
          ? uri.fsPath
          : path.dirname(uri.fsPath);
      } else if (vscode.workspace.workspaceFolders) {
        targetDir = vscode.workspace.workspaceFolders[0].uri.fsPath;
      } else {
        return vscode.window.showErrorMessage("Откройте папку проекта!");
      }

      const rawName = await vscode.window.showInputBox({
        prompt: "Введите название сущности (например: users или products)",
        placeHolder: "users",
      });

      if (!rawName) return;
      const name = rawName.trim().toLowerCase();
      const moduleDir = path.join(targetDir, name);

      fs.mkdirSync(moduleDir, { recursive: true });

      const serviceCode = `// Бизнес-логика для ${name}
const items = [];

exports.findAll = async () => items;
exports.create = async (data) => {
  const newItem = { id: Date.now(), ...data };
  items.push(newItem);
  return newItem;
};
exports.remove = async (id) => {
  const index = items.findIndex(item => item.id === Number(id));
  if (index === -1) return false;
  items.splice(index, 1);
  return true;
};
`;

      const controllerCode = `const ${name}Service = require('./${name}.service');

exports.getAll = async (req, res) => {
  const data = await ${name}Service.findAll();
  res.json(data);
};

exports.create = async (req, res) => {
  const created = await ${name}Service.create(req.body);
  res.status(201).json(created);
};

exports.remove = async (req, res) => {
  const ok = await ${name}Service.remove(req.params.id);
  if (!ok) return res.status(404).json({ message: 'Не найдено' });
  res.json({ deleted: true });
};
`;

      const routesCode = `const express = require('express');
const router = express.Router();
const controller = require('./${name}.controller');

router.get('/', controller.getAll);
router.post('/', controller.create);
router.delete('/:id', controller.remove);

module.exports = router;
`;

      fs.writeFileSync(
        path.join(moduleDir, `${name}.service.js`),
        serviceCode,
        "utf-8",
      );
      fs.writeFileSync(
        path.join(moduleDir, `${name}.controller.js`),
        controllerCode,
        "utf-8",
      );
      fs.writeFileSync(
        path.join(moduleDir, `${name}.routes.js`),
        routesCode,
        "utf-8",
      );

      vscode.window.showInformationMessage(
        `CRUD-модуль "${name}" успешно создан!`,
      );
    },
  );

  context.subscriptions.push(createCrudCmd);
}

module.exports = { registerCrudGenerator };
