import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_API_URL,
  DEFAULT_BASE_URL,
  DEFAULT_REPORT_PATH,
  DEFAULT_SCENARIO_TIMEOUT_MS,
  buildChromeArgs,
  buildReport,
  filterConsoleErrors,
  formatReportSummary,
  formatReportText,
  formatScenarioLine,
  isAllowedConsoleError,
  parseArgs,
  resolveChromePath,
} from "../../../scripts/e2e_lib.mjs";

test("parseArgs applies defaults, env vars, CLI overrides, and validates inputs", () => {
  const defaults = parseArgs([], {});
  assert.deepEqual(defaults, {
    baseUrl: DEFAULT_BASE_URL,
    apiUrl: DEFAULT_API_URL,
    chromePath: undefined,
    reportPath: DEFAULT_REPORT_PATH,
    scenarioTimeoutMs: DEFAULT_SCENARIO_TIMEOUT_MS,
    help: false,
  });

  const fromEnv = parseArgs([], {
    BASE_URL: "https://web.example/",
    API_URL: "https://api.example///",
    CHROME_PATH: "   ",
    E2E_REPORT_PATH: "out/report.json",
  });
  assert.equal(fromEnv.baseUrl, "https://web.example");
  assert.equal(fromEnv.apiUrl, "https://api.example");
  assert.equal(fromEnv.chromePath, undefined);
  assert.equal(fromEnv.reportPath, "out/report.json");

  const fromCli = parseArgs(
    [
      "--base-url",
      "http://127.0.0.1:3000/",
      "--api-url=http://127.0.0.1:8000/",
      "--chrome-path",
      "/usr/bin/chromium",
      "--report=custom.json",
      "--timeout-ms",
      "45000",
      "--help",
    ],
    { BASE_URL: "https://ignored.example" },
  );
  assert.deepEqual(fromCli, {
    baseUrl: "http://127.0.0.1:3000",
    apiUrl: "http://127.0.0.1:8000",
    chromePath: "/usr/bin/chromium",
    reportPath: "custom.json",
    scenarioTimeoutMs: 45000,
    help: true,
  });

  assert.throws(() => parseArgs(["--unknown"], {}), /Unknown argument/);
  assert.throws(() => parseArgs(["--base-url"], {}), /Missing value/);
  assert.throws(() => parseArgs(["--base-url", "not-a-url"], {}), /Invalid BASE_URL/);
  assert.throws(() => parseArgs(["--timeout-ms", "0"], {}), /Invalid --timeout-ms/);
});

test("console error allow-list filters harmless noise and preserves real errors", () => {
  const benign = [
    {
      source: "Log.entryAdded(network)",
      message: "Failed to load resource: the server responded with a status of 404 ()",
      url: "https://taxsetu-workbench.vercel.app/favicon.ico",
    },
    "GET https://taxsetu-workbench.vercel.app/favicon.ico 404 (Not Found)",
    "ResizeObserver loop limit exceeded",
    { source: "console.error", message: "ResizeObserver loop completed with undelivered notifications." },
    { source: "Log.entryAdded(network)", message: "Failed to load resource: net::ERR_ABORTED", url: "https://example/hero.webp" },
    { source: "Log.entryAdded(network)", message: "Failed to load resource: the server responded with a status of 404 (Not Found)", url: "http://localhost:3765/api/v1/supplier-replies/not-a-real-link" },
  ];

  for (const entry of benign) {
    assert.equal(isAllowedConsoleError(entry), true, `Expected benign error to be allowed: ${JSON.stringify(entry)}`);
  }

  const actionable = [
    { source: "Runtime.exceptionThrown", message: "TypeError: Cannot read properties of null", url: "https://example/app.js" },
    {
      source: "Log.entryAdded(network)",
      message: "Failed to load resource: the server responded with a status of 500 ()",
      url: "https://taxsetu-workbench.vercel.app/api/v1/audit",
    },
    {
      source: "Log.entryAdded(network)",
      message: "Failed to load resource: the server responded with a status of 404 ()",
      url: "https://taxsetu-workbench.vercel.app/api/v1/books",
    },
    {
      source: "Log.entryAdded(network)",
      message: "Failed to load resource: the server responded with a status of 500 ()",
      url: "https://taxsetu-workbench.vercel.app/favicon.ico",
    },
    "Hydration failed because the server rendered HTML didn't match the client",
    { source: "Log.entryAdded(network)", message: "Failed to load resource: the server responded with a status of 404 ()", url: "https://example/api/v1/supplier-replies/eyJhIjoxfQ.sig" },
  ];

  for (const entry of actionable) {
    assert.equal(isAllowedConsoleError(entry), false, `Expected actionable error not to be ignored: ${JSON.stringify(entry)}`);
  }

  const filtered = filterConsoleErrors([...benign, ...actionable]);
  assert.equal(filtered.ignored.length, benign.length);
  assert.equal(filtered.errors.length, actionable.length);
});

test("resolveChromePath and buildChromeArgs resolve OS locations and Linux --no-sandbox", () => {
  assert.equal(
    resolveChromePath({
      env: { CHROME_PATH: "/custom/chrome" },
      platform: "linux",
      existsSync: (p) => p === "/custom/chrome",
    }),
    "/custom/chrome",
  );
  assert.throws(
    () => resolveChromePath({ env: { CHROME_PATH: "/missing/chrome" }, platform: "linux", existsSync: () => false }),
    /CHROME_PATH/,
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: "win32",
      existsSync: (p) => p === "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    }),
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  );

  assert.equal(
    resolveChromePath({
      env: { PATH: "/usr/local/bin:/usr/bin" },
      platform: "linux",
      existsSync: (p) => p === "/usr/bin/google-chrome-stable",
    }),
    "/usr/bin/google-chrome-stable",
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: "darwin",
      existsSync: (p) => p === "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    }),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  );

  assert.throws(
    () => resolveChromePath({ env: {}, platform: "linux", existsSync: () => false }),
    /Could not find Chrome\/Chromium/,
  );

  const linuxArgs = buildChromeArgs({ port: 9222, userDataDir: "/tmp/p", platform: "linux" });
  assert.ok(linuxArgs.includes("--headless=new"));
  assert.ok(linuxArgs.includes("--remote-debugging-port=9222"));
  assert.ok(linuxArgs.includes("--user-data-dir=/tmp/p"));
  assert.ok(linuxArgs.includes("--no-sandbox"));

  const winArgs = buildChromeArgs({ port: 9222, userDataDir: "C:\\temp\\p", platform: "win32" });
  assert.ok(!winArgs.includes("--no-sandbox"));
});

test("report formatters and buildReport handle pass, fail, and demo-disabled skip summaries", () => {
  const mixed = [
    { name: "1. Public pages", ok: true, ms: 420.4, detail: "4 pages" },
    { name: "2. Demo sign-in", ok: false, ms: 1500, detail: "button disabled", consoleErrors: [{ message: "500" }] },
  ];
  assert.equal(formatScenarioLine(mixed[0]), "PASS 1. Public pages (420 ms) 4 pages");
  assert.equal(formatScenarioLine(mixed[1]), "FAIL 2. Demo sign-in (1500 ms) button disabled");
  assert.equal(formatReportSummary(mixed), "1/2 scenarios passed");

  const mixedReport = buildReport({
    baseUrl: DEFAULT_BASE_URL,
    apiUrl: DEFAULT_API_URL,
    startedAt: "2026-11-30T00:00:00.000Z",
    durationMs: 1920,
    results: mixed,
  });
  assert.equal(mixedReport.ok, false);
  assert.equal(mixedReport.passed, 1);
  assert.equal(mixedReport.failed, 1);
  assert.equal(mixedReport.skipped, 0);
  assert.equal(mixedReport.scenarios[1].status, "FAIL");
  assert.deepEqual(mixedReport.scenarios[1].consoleErrors, [{ message: "500" }]);

  const skippedRun = [
    { name: "1. Public pages", ok: true, ms: 300, detail: "4 pages" },
    { name: "2. Demo sign-in", ok: true, skipped: true, ms: 0, detail: "demo disabled" },
    { name: "9. API checks", ok: true, ms: 120, detail: "health ok" },
  ];
  assert.equal(formatScenarioLine(skippedRun[1]), "SKIP 2. Demo sign-in (0 ms) demo disabled");
  assert.equal(formatReportSummary(skippedRun), "2/2 scenarios passed (1 skipped)");
  assert.match(formatReportText(skippedRun), /SKIP 2\. Demo sign-in[\s\S]*2\/2 scenarios passed \(1 skipped\)$/);

  const skippedReport = buildReport({
    baseUrl: DEFAULT_BASE_URL,
    apiUrl: DEFAULT_API_URL,
    startedAt: "2026-11-30T00:00:00.000Z",
    durationMs: 420,
    results: skippedRun,
  });
  assert.equal(skippedReport.ok, true);
  assert.equal(skippedReport.passed, 2);
  assert.equal(skippedReport.failed, 0);
  assert.equal(skippedReport.skipped, 1);
  assert.equal(skippedReport.total, 3);
  assert.equal(skippedReport.scenarios[1].status, "SKIPPED");
});
