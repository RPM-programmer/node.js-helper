const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

class HelperSidebarProvider {
  constructor() {
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    // Корневой уровень: 4 удобные категории
    if (!element) {
      return [
        this.createCategory(
          "Проект и модули",
          "projectGroup",
          "folder-library",
          true,
        ),
        this.createCategory("Код и API", "codeGroup", "code", true),
        this.createCategory("Окружение и система", "envGroup", "tools", true),
        this.createCategory(
          "Скрипты package.json",
          "scriptsGroup",
          "terminal",
          true,
        ),
      ];
    }

    // 1. Категория: Проект и модули
    if (element.contextValue === "projectGroup") {
      return [
        this.createActionItem(
          "Инициализировать проект",
          "Создать структуру и package.json",
          "nodejs-helper.initProject",
          "rocket",
        ),
        this.createActionItem(
          "Создать CRUD-модуль",
          "Сгенерировать controller, service, routes",
          "nodejs-helper.createCrud",
          "new-folder",
        ),
        this.createActionItem(
          "Статистика проекта",
          "Подсчитать файлы, строки кода и роуты",
          "nodejs-helper.projectStats",
          "graph",
        ),
        this.createActionItem(
          "Сканировать зависимости",
          "Проверить обновления пакетов",
          "nodejs-helper.checkDeps",
          "package",
        ),
        this.createActionItem(
          "Аудит безопасности",
          "Проверить уязвимости (npm audit)",
          "nodejs-helper.securityAudit",
          "shield",
        ),
        this.createActionItem(
          "Очистка node_modules",
          "Узнать вес и переустановить пакеты",
          "nodejs-helper.cleanModules",
          "trash",
        ),
      ];
    }

    // 2. Категория: Код и API
    if (element.contextValue === "codeGroup") {
      return [
        this.createActionItem(
          "JSON → JSDoc типы",
          "Создать @typedef из выделенного JSON",
          "nodejs-helper.jsonToJsdoc",
          "symbol-interface",
        ),
        this.createActionItem(
          "Конвертер require ↔ import",
          "Перевести текущий файл в ESM или CJS",
          "nodejs-helper.convertModules",
          "arrow-swap",
        ),
        this.createActionItem(
          "Бенчмарк скорости кода",
          "Замерить время выполнения выделенного кода",
          "nodejs-helper.benchmarkCode",
          "dashboard",
        ),
        this.createActionItem(
          "Очистить console.log",
          "Найти и удалить отладочные логи",
          "nodejs-helper.cleanLogs",
          "clear-all",
        ),
        this.createActionItem(
          "Справочник HTTP-статусов",
          "Выбрать и вставить res.status(...)",
          "nodejs-helper.httpStatuses",
          "globe",
        ),
        this.createActionItem(
          "Вставить Cron-расписание",
          "Готовые шаблоны для планировщика задач",
          "nodejs-helper.insertCron",
          "clock",
        ),
      ];
    }

    // 3. Категория: Окружение и система
    if (element.contextValue === "envGroup") {
      return [
        this.createActionItem(
          "Выбрать порт сервера",
          "Найти свободный порт и записать в .env",
          "nodejs-helper.selectPort",
          "server",
        ),
        this.createActionItem(
          "Проверить .env и .env.example",
          "Сверить переменные окружения",
          "nodejs-helper.checkEnv",
          "key",
        ),
        this.createActionItem(
          "Генератор секретов и UUID",
          "Создать JWT_SECRET, API Key или пароль",
          "nodejs-helper.generateSecret",
          "lock",
        ),
        this.createActionItem(
          "Версия Node.js (NVM)",
          "Переключить версию Node.js и обновить .nvmrc",
          "nodejs-helper.switchNodeVersion",
          "versions",
        ),
      ];
    }

    // 4. Категория: Скрипты package.json
    if (element.contextValue === "scriptsGroup") {
      const folders = vscode.workspace.workspaceFolders;
      if (!folders) return [new vscode.TreeItem("Откройте папку проекта")];

      const pkgPath = path.join(folders[0].uri.fsPath, "package.json");
      if (!fs.existsSync(pkgPath)) {
        return [new vscode.TreeItem("Файл package.json не найден")];
      }

      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
        const scripts = pkg.scripts || {};
        const scriptNames = Object.keys(scripts);

        if (scriptNames.length === 0) {
          return [new vscode.TreeItem("В package.json нет скриптов")];
        }

        return scriptNames.map((name) => {
          const item = new vscode.TreeItem(
            `npm run ${name}`,
            vscode.TreeItemCollapsibleState.None,
          );
          item.description = scripts[name];
          item.tooltip = `Запустить: ${scripts[name]}`;
          item.iconPath = new vscode.ThemeIcon("play");
          item.command = {
            command: "nodejs-helper.runScript",
            title: `Запустить ${name}`,
            arguments: [name],
          };
          return item;
        });
      } catch (e) {
        return [new vscode.TreeItem("Ошибка чтения package.json")];
      }
    }

    return [];
  }

  createCategory(label, contextValue, iconName, expanded) {
    const item = new vscode.TreeItem(
      label,
      expanded
        ? vscode.TreeItemCollapsibleState.Expanded
        : vscode.TreeItemCollapsibleState.Collapsed,
    );
    item.contextValue = contextValue;
    item.iconPath = new vscode.ThemeIcon(iconName);
    return item;
  }

  createActionItem(label, tooltip, commandId, iconName) {
    const item = new vscode.TreeItem(
      label,
      vscode.TreeItemCollapsibleState.None,
    );
    item.tooltip = tooltip;
    item.iconPath = new vscode.ThemeIcon(iconName);
    item.command = { command: commandId, title: label };
    return item;
  }
}

function registerSidebar(context) {
  const provider = new HelperSidebarProvider();
  const treeView = vscode.window.registerTreeDataProvider(
    "nodejs-helper-menu",
    provider,
  );

  const runScriptCmd = vscode.commands.registerCommand(
    "nodejs-helper.runScript",
    (scriptName) => {
      const terminal = vscode.window.createTerminal(`npm: ${scriptName}`);
      terminal.show();
      terminal.sendText(`npm run ${scriptName}`);
    },
  );

  const watcher = vscode.workspace.createFileSystemWatcher("**/package.json");
  watcher.onDidChange(() => provider.refresh());
  watcher.onDidCreate(() => provider.refresh());
  watcher.onDidDelete(() => provider.refresh());

  context.subscriptions.push(treeView, runScriptCmd, watcher);
}

module.exports = { registerSidebar };
