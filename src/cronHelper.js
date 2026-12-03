const vscode = require("vscode");

const CRON_PRESETS = [
  { expr: "* * * * *", desc: "Каждую минуту" },
  { expr: "*/5 * * * *", desc: "Каждые 5 минут" },
  { expr: "*/15 * * * *", desc: "Каждые 15 минут" },
  { expr: "0 * * * *", desc: "Каждый час (в 00 минут)" },
  { expr: "0 */6 * * *", desc: "Каждые 6 часов" },
  { expr: "0 0 * * *", desc: "Каждый день в полночь (00:00)" },
  { expr: "0 9 * * 1-5", desc: "По будням в 09:00 утра" },
  { expr: "0 0 * * 0", desc: "Каждое воскресенье в 00:00" },
  { expr: "0 0 1 * *", desc: "Первого числа каждого месяца в 00:00" },
];

function explainCron(expr) {
  const preset = CRON_PRESETS.find((p) => p.expr === expr.trim());
  if (preset) return preset.desc;

  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;

  const [min, hour, day, month, weekday] = parts;
  return `Минута: \`${min}\` | Час: \`${hour}\` | День месяца: \`${day}\` | Месяц: \`${month}\` | День недели: \`${weekday}\``;
}

function registerCronHelper(context) {
  // 1. Вставка готового Cron-шаблона
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.insertCron",
    async () => {
      const items = CRON_PRESETS.map((p) => ({
        label: `$(clock) ${p.expr}`,
        description: p.desc,
        expr: p.expr,
      }));

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: "Выберите расписание для вставки:",
      });

      if (!selected) return;

      const editor = vscode.window.activeTextEditor;
      if (editor) {
        await editor.edit((editBuilder) => {
          editBuilder.insert(editor.selection.active, `'${selected.expr}'`);
        });
      } else {
        await vscode.env.clipboard.writeText(selected.expr);
        vscode.window.showInformationMessage(`Скопировано: ${selected.expr}`);
      }
    },
  );

  // 2. Расшифровка Cron при наведении мыши в коде
  const hoverProvider = vscode.languages.registerHoverProvider(
    ["javascript", "typescript"],
    {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(
          position,
          /['"`]([*0-9/,-]+\s+){4}[*0-9/,-]+['"`]/,
        );
        if (!range) return;

        const raw = document.getText(range).slice(1, -1);
        const explanation = explainCron(raw);
        if (!explanation) return;

        return new vscode.Hover(
          `**Cron-расписание \`${raw}\`**\n\n${explanation}`,
        );
      },
    },
  );

  context.subscriptions.push(cmd, hoverProvider);
}

module.exports = { registerCronHelper };
