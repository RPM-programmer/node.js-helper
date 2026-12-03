const { registerProjectInit } = require("./src/projectInit");
const { registerEnvHelper } = require("./src/envHelper");
const { registerDepsChecker } = require("./src/depsChecker");
const { registerCodeAnalyzer } = require("./src/codeAnalyzer");
const { registerSidebar } = require("./src/sidebarProvider");
const { registerPortManager } = require("./src/portManager");
const { registerCrudGenerator } = require("./src/crudGenerator");
const { registerApiTester } = require("./src/apiTester");
const { registerJsdocGenerator } = require("./src/jsdocGenerator");
const { registerLogCleaner } = require("./src/logCleaner");
const { registerBundleSize } = require("./src/bundleSize");
const { registerSecurityAudit } = require("./src/securityAudit");
const { registerHttpStatusHelper } = require("./src/httpStatusHelper");
const { registerSecretGenerator } = require("./src/secretGenerator");
const { registerModuleConverter } = require("./src/moduleConverter");
const { registerBenchmarkHelper } = require("./src/benchmarkHelper");
const { registerCronHelper } = require("./src/cronHelper");
const { registerCleanerHelper } = require("./src/cleanerHelper");
const { registerProjectStats } = require("./src/projectStats");
const { registerNvmSwitcher } = require("./src/nvmSwitcher");

function activate(context) {
  registerProjectInit(context);
  registerEnvHelper(context);
  registerDepsChecker(context);
  registerCodeAnalyzer(context);
  registerSidebar(context);
  registerPortManager(context);
  registerCrudGenerator(context);
  registerApiTester(context);
  registerJsdocGenerator(context);
  registerLogCleaner(context);
  registerBundleSize(context);
  registerSecurityAudit(context);
  registerHttpStatusHelper(context);
  registerSecretGenerator(context);
  registerModuleConverter(context);
  registerBenchmarkHelper(context);
  registerCronHelper(context);
  registerCleanerHelper(context);
  registerProjectStats(context);
  registerNvmSwitcher(context);

  console.log("Node.js Hyper Helper (все 20 модулей) успешно активирован!");
}

function deactivate() {}

module.exports = { activate, deactivate };
