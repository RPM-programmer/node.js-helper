const vscode = require("vscode");
const vm = require("vm");
const { performance } = require("perf_hooks");

function registerBenchmarkHelper(context) {
  const cmd = vscode.commands.registerCommand(
    "nodejs-helper.benchmarkCode",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.selection.isEmpty) {
        return vscode.window.showWarningMessage(
          "Выделите в редакторе кусок кода, скорость которого нужно замерить!",
        );
      }

      const code = editor.document.getText(editor.selection);
      const iterInput = await vscode.window.showInputBox({
        prompt: "Сколько раз выполнить выделенный код для замера?",
        value: "1000",
        validateInput: (val) =>
          /^\d+$/.test(val) && Number(val) > 0
            ? null
            : "Введите положительное число",
      });

      if (!iterInput) return;
      const iterations = Number(iterInput);

      try {
        const sandbox = {
          console,
          Math,
          Date,
          JSON,
          Array,
          Object,
          String,
          Number,
          RegExp,
          Buffer,
        };
        vm.createContext(sandbox);
        const script = new vm.Script(code);

        // Прогрев JIT-компилятора
        script.runInContext(sandbox, { timeout: 2000 });

        const start = performance.now();
        for (let i = 0; i < iterations; i++) {
          script.runInContext(sandbox, { timeout: 2000 });
        }
        const end = performance.now();

        const totalMs = (end - start).toFixed(3);
        const avgMs = ((end - start) / iterations).toFixed(5);

        vscode.window.showInformationMessage(
          `⏱️ Бенчмарк (${iterations} итераций): всего ${totalMs} мс | в среднем ${avgMs} мс за вызов`,
        );
      } catch (err) {
        vscode.window.showErrorMessage(
          `🔴 Ошибка выполнения фрагмента: ${err.message}`,
        );
      }
    },
  );

  context.subscriptions.push(cmd);
}

module.exports = { registerBenchmarkHelper };
