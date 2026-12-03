const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function registerProjectInit(context) {
  const initCmd = vscode.commands.registerCommand(
    "nodejs-helper.initProject",
    async () => {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) {
        return vscode.window.showErrorMessage(
          "Сначала откройте пустую папку для нового проекта!",
        );
      }

      const rootPath = folders[0].uri.fsPath;

      // 1. Выбор типа проекта
      const projectType = await vscode.window.showQuickPick(
        [
          {
            label: "REST API Сервер (Express)",
            description: "Готовый веб-сервер с роутами и .env",
            value: "express",
          },
          {
            label: "Консольный скрипт / Бот",
            description: "Базовый Node.js проект с точкой входа",
            value: "basic",
          },
        ],
        { placeHolder: "Шаг 1/3: Выберите тип Node.js проекта" },
      );
      if (!projectType) return;

      // 2. Выбор дополнительных пакетов и настроек (можно выбрать несколько)
      const features = await vscode.window.showQuickPick(
        [
          {
            label: "dotenv",
            description: "Поддержка файла .env для секретов и портов",
            picked: true,
          },
          {
            label: "nodemon",
            description: "Автоперезапуск сервера при изменении кода (dev)",
            picked: true,
          },
          {
            label: "cors",
            description: "Разрешение кросс-доменных запросов (для API)",
            picked: projectType.value === "express",
          },
          {
            label: "Создать .gitignore",
            description: "Исключить node_modules и .env из Git",
            picked: true,
          },
        ],
        {
          canPickMany: true,
          placeHolder:
            "Шаг 2/3: Отметьте нужные пакеты и файлы (Пробел — выбрать, Enter — далее)",
        },
      );
      if (!features) return;

      // 3. Выбор структуры папок
      const folderStructure = await vscode.window.showQuickPick(
        [
          {
            label: "Модульная (src/routes, src/controllers)",
            value: "modular",
          },
          { label: "Простая (только index.js в корне)", value: "flat" },
        ],
        { placeHolder: "Шаг 3/3: Выберите структуру папок" },
      );
      if (!folderStructure) return;

      const selectedLabels = features.map((f) => f.label);
      const deps = [];
      const devDeps = [];

      if (projectType.value === "express") deps.push("express");
      if (selectedLabels.includes("dotenv")) deps.push("dotenv");
      if (selectedLabels.includes("cors")) deps.push("cors");
      if (selectedLabels.includes("nodemon")) devDeps.push("nodemon");

      // Создаем package.json, если его еще нет
      const pkgPath = path.join(rootPath, "package.json");
      if (!fs.existsSync(pkgPath)) {
        const pkgData = {
          name: path.basename(rootPath).toLowerCase().replace(/\s+/g, "-"),
          version: "1.0.0",
          main:
            folderStructure.value === "modular" ? "src/index.js" : "index.js",
          scripts: {
            start:
              folderStructure.value === "modular"
                ? "node src/index.js"
                : "node index.js",
            ...(devDeps.includes("nodemon") && {
              dev:
                folderStructure.value === "modular"
                  ? "nodemon src/index.js"
                  : "nodemon index.js",
            }),
          },
        };
        fs.writeFileSync(pkgPath, JSON.stringify(pkgData, null, 2), "utf-8");
      }

      // Создаем .gitignore
      if (selectedLabels.includes("Создать .gitignore")) {
        fs.writeFileSync(
          path.join(rootPath, ".gitignore"),
          "node_modules/\n.env\n.DS_Store\n",
          "utf-8",
        );
      }

      // Создаем .env и .env.example, если выбран dotenv
      if (selectedLabels.includes("dotenv")) {
        fs.writeFileSync(path.join(rootPath, ".env"), "PORT=3000\n", "utf-8");
        fs.writeFileSync(
          path.join(rootPath, ".env.example"),
          "PORT=\n",
          "utf-8",
        );
      }

      // Генерируем стартовый код
      let entryCode = "";
      if (selectedLabels.includes("dotenv")) {
        entryCode += `require('dotenv').config();\n`;
      }

      if (projectType.value === "express") {
        entryCode += `const express = require('express');\n`;
        if (selectedLabels.includes("cors"))
          entryCode += `const cors = require('cors');\n`;
        entryCode += `\nconst app = express();\nconst PORT = process.env.PORT || 3000;\n\n`;
        if (selectedLabels.includes("cors")) entryCode += `app.use(cors());\n`;
        entryCode += `app.use(express.json());\n\n`;
        entryCode += `app.get('/', (req, res) => {\n  res.json({ status: 'OK', message: 'Сервер работает!' });\n});\n\n`;
        entryCode += `app.listen(PORT, () => {\n  console.log(\`Сервер запущен на http://localhost:\${PORT}\`);\n});\n`;
      } else {
        entryCode += `\nconsole.log('Node.js проект успешно запущен!');\n`;
      }

      // Записываем файлы в зависимости от выбранной структуры
      if (folderStructure.value === "modular") {
        fs.mkdirSync(path.join(rootPath, "src", "routes"), { recursive: true });
        fs.mkdirSync(path.join(rootPath, "src", "controllers"), {
          recursive: true,
        });
        fs.writeFileSync(
          path.join(rootPath, "src", "index.js"),
          entryCode,
          "utf-8",
        );
      } else {
        fs.writeFileSync(path.join(rootPath, "index.js"), entryCode, "utf-8");
      }

      // Запускаем установку пакетов в терминале VS Code
      if (deps.length > 0 || devDeps.length > 0) {
        const terminal = vscode.window.createTerminal("Node.js Helper Setup");
        terminal.show();
        if (deps.length > 0) terminal.sendText(`npm install ${deps.join(" ")}`);
        if (devDeps.length > 0)
          terminal.sendText(`npm install -D ${devDeps.join(" ")}`);
      }

      vscode.window.showInformationMessage("Проект успешно инициализирован!");
    },
  );

  context.subscriptions.push(initCmd);
}

module.exports = { registerProjectInit };
