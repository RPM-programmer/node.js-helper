const vscode = require("vscode");

const sizeCache = new Map();

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb.toFixed(1)} kB`;
}

function registerBundleSize(context) {
  const hoverProvider = vscode.languages.registerHoverProvider(
    ["javascript", "typescript"],
    {
      async provideHover(document, position) {
        const lineText = document.lineAt(position.line).text;
        // Ищем require('pkg') или import ... from 'pkg'
        const pkgRegex =
          /(?:require\s*\(\s*|from\s+)['"`]([^./'"`][^'"`]*)['"`]/;
        const match = lineText.match(pkgRegex);
        if (!match) return;

        const rawPkg = match[1];
        // Отбрасываем подпути вроде lodash/get -> lodash, но сохраняем @scope/pkg
        const pkgName = rawPkg.startsWith("@")
          ? rawPkg.split("/").slice(0, 2).join("/")
          : rawPkg.split("/")[0];

        // Игнорируем встроенные модули Node.js
        const builtIns = [
          "fs",
          "path",
          "http",
          "https",
          "crypto",
          "os",
          "url",
          "util",
          "events",
          "stream",
          "net",
          "child_process",
        ];
        if (builtIns.includes(pkgName)) {
          return new vscode.Hover(
            `**${pkgName}** — встроенный модуль Node.js (0 kB)`,
          );
        }

        if (sizeCache.has(pkgName)) {
          return new vscode.Hover(sizeCache.get(pkgName));
        }

        try {
          const res = await fetch(
            `https://bundlephobia.com{encodeURIComponent(pkgName)}`,
          );
          if (!res.ok) return;

          const data = await res.json();
          const markdown = new vscode.MarkdownString(
            `**Пакет \`${pkgName}\` (v${data.version})**\n\n` +
              `* Минифицированный: **${formatBytes(data.size)}**\n` +
              `* Gzip (сжатый): **${formatBytes(data.gzip)}**`,
          );

          sizeCache.set(pkgName, markdown);
          return new vscode.Hover(markdown);
        } catch (e) {
          return;
        }
      },
    },
  );

  context.subscriptions.push(hoverProvider);
}

module.exports = { registerBundleSize };
