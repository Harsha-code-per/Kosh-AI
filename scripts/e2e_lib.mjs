/**
 * Pure helper utilities for scripts/e2e_browser.mjs (Node 22+, ESM, stdlib only).
 */
import fs from "node:fs";
import path from "node:path";

export const DEFAULT_BASE_URL = "https://kosh-ai-web.vercel.app";
export const DEFAULT_API_URL = "https://kosh-ai-api.vercel.app";
export const DEFAULT_REPORT_PATH = "e2e-report.json";
export const DEFAULT_SCENARIO_TIMEOUT_MS = 90_000;

// Derived from docs/IMPORT.md and apps/ca-workbench-web/lib/importer.test.ts for the bundled sample files.
export const EXPECTED_SAMPLE_COUNTS = Object.freeze({
  exact: 33,
  fuzzy: 1,
  mismatch: 2,
  missing2b: 4,
  onlyIn2b: 3,
});

function trimUrl(raw, label) {
  const value = String(raw || "").trim().replace(/\/+$/, "");
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid ${label}: ${JSON.stringify(raw)}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid ${label} protocol (${parsed.protocol}): ${value}`);
  }
  return value;
}

function readOptionValue(argv, index, flag) {
  const next = argv[index + 1];
  if (next === undefined || next.startsWith("-")) {
    throw new Error(`Missing value for ${flag}`);
  }
  return next;
}

/**
 * Parse CLI arguments and environment variables into normalized E2E runner options.
 */
export function parseArgs(argv = [], env = {}) {
  let baseUrl = env.BASE_URL?.trim() || DEFAULT_BASE_URL;
  let apiUrl = env.API_URL?.trim() || DEFAULT_API_URL;
  let chromePath = env.CHROME_PATH?.trim() || undefined;
  let reportPath = env.E2E_REPORT_PATH?.trim() || DEFAULT_REPORT_PATH;
  let scenarioTimeoutMs = DEFAULT_SCENARIO_TIMEOUT_MS;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }

    const eqIndex = arg.indexOf("=");
    const flag = eqIndex >= 0 ? arg.slice(0, eqIndex) : arg;
    const inlineValue = eqIndex >= 0 ? arg.slice(eqIndex + 1) : undefined;
    const takeValue = () => (inlineValue !== undefined ? inlineValue : readOptionValue(argv, i++, flag));

    if (flag === "--base-url") {
      baseUrl = takeValue();
    } else if (flag === "--api-url") {
      apiUrl = takeValue();
    } else if (flag === "--chrome-path") {
      chromePath = takeValue().trim() || undefined;
    } else if (flag === "--report") {
      reportPath = takeValue().trim() || DEFAULT_REPORT_PATH;
    } else if (flag === "--timeout-ms") {
      const parsed = Number(takeValue());
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --timeout-ms value: ${parsed}`);
      }
      scenarioTimeoutMs = Math.round(parsed);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return {
    baseUrl: trimUrl(baseUrl, "BASE_URL"),
    apiUrl: trimUrl(apiUrl, "API_URL"),
    chromePath,
    reportPath,
    scenarioTimeoutMs,
    help,
  };
}

function normalizeErrorText(entry) {
  if (typeof entry === "string") {
    return { message: entry, url: "", combined: entry };
  }
  const message = String(entry?.message ?? entry?.text ?? "");
  const url = String(entry?.url ?? "");
  return { message, url, combined: `${message} ${url}`.trim() };
}

/**
 * Known harmless browser noise that should not fail an E2E scenario.
 */
export const CONSOLE_ERROR_ALLOWLIST = Object.freeze([
  {
    name: "favicon-404",
    match: ({ message, url, combined }) =>
      /favicon(\.ico)?/i.test(`${url} ${message}`) &&
      (/\b404\b/i.test(combined) || (/failed to load resource/i.test(message) && !/\b[45]\d\d\b/.test(message))),
  },
  {
    name: "resize-observer-loop",
    match: ({ combined }) => /ResizeObserver loop/i.test(combined),
  },
  {
    // the role-guard scenario opens a made-up reply link on purpose; the API must refuse it with 404
    name: "expected-404-fake-reply-link",
    match: ({ url, combined }) => /\/api\/v1\/supplier-replies\/not-a-real-link$/.test(url || combined.split(" ").pop()) && /\b404\b/.test(combined),
  },
  {
    // Scenario 8b opens a client record after the owner revokes the link; the page must get 403 and say so.
    name: "expected-403-revoked-client-link",
    match: ({ url, combined }) => /\/api\/v1\/firm-clients\/current$/.test(url || combined.split(" ").pop().replace(/[()]/g, "")) && /\b403\b/.test(combined),
  },
  {
    name: "net-err-aborted",
    match: ({ combined }) => /\bnet::ERR_ABORTED\b/i.test(combined),
  },
]);

/**
 * Return true when a captured browser console/log/exception entry matches the harmless allow-list.
 */
export function isAllowedConsoleError(entry) {
  const normalized = normalizeErrorText(entry);
  return CONSOLE_ERROR_ALLOWLIST.some((rule) => rule.match(normalized));
}

/**
 * Partition captured browser error entries into actionable errors and allow-listed noise.
 */
export function filterConsoleErrors(entries = []) {
  const errors = [];
  const ignored = [];
  for (const entry of entries) {
    if (isAllowedConsoleError(entry)) {
      ignored.push(entry);
    } else {
      errors.push(entry);
    }
  }
  return { errors, ignored };
}

function findOnPath(names, pathEnv, platform, existsSync) {
  if (!pathEnv) return undefined;
  const sep = platform === "win32" ? ";" : ":";
  const join = platform === "win32" ? path.win32.join : path.posix.join;
  const dirs = pathEnv.split(sep).map((d) => d.trim()).filter(Boolean);
  for (const dir of dirs) {
    for (const name of names) {
      const candidate = join(dir, name);
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

/**
 * Resolve the Chrome/Chromium executable path from CHROME_PATH or standard OS locations.
 */
export function resolveChromePath(options = {}) {
  const {
    chromePath,
    env = process.env,
    platform = process.platform,
    existsSync = fs.existsSync,
    pathEnv = env.PATH ?? env.Path ?? "",
  } = options;

  const explicit = (chromePath ?? env.CHROME_PATH ?? "").trim();
  if (explicit) {
    if (existsSync(explicit)) return explicit;
    if (!/[\\/]/.test(explicit)) {
      const fromPath = findOnPath([explicit], pathEnv, platform, existsSync);
      if (fromPath) return fromPath;
    }
    throw new Error(`CHROME_PATH does not point to an existing executable: ${explicit}`);
  }

  const checked = [];
  if (platform === "win32") {
    const candidates = [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    ];
    if (env.LOCALAPPDATA) {
      candidates.push(path.win32.join(env.LOCALAPPDATA, "Google\\Chrome\\Application\\chrome.exe"));
    }
    for (const candidate of candidates) {
      checked.push(candidate);
      if (existsSync(candidate)) return candidate;
    }
    const fromPath = findOnPath(["chrome.exe"], pathEnv, platform, existsSync);
    if (fromPath) return fromPath;
    checked.push("PATH:chrome.exe");
  } else if (platform === "darwin") {
    const candidates = [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    ];
    for (const candidate of candidates) {
      checked.push(candidate);
      if (existsSync(candidate)) return candidate;
    }
    const fromPath = findOnPath(["google-chrome", "chromium"], pathEnv, platform, existsSync);
    if (fromPath) return fromPath;
    checked.push("PATH:google-chrome,chromium");
  } else {
    const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
    const fromPath = findOnPath(names, pathEnv, platform, existsSync);
    if (fromPath) return fromPath;
    const candidates = [
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/snap/bin/chromium",
    ];
    checked.push(...names.map((n) => `PATH:${n}`), ...candidates);
    for (const candidate of candidates) {
      if (existsSync(candidate)) return candidate;
    }
  }

  throw new Error(
    `Could not find Chrome/Chromium (${platform}). Set CHROME_PATH or install Chrome. Checked: ${checked.join(", ")}`,
  );
}

/**
 * Build headless Chrome CLI arguments for CDP automation.
 */
export function buildChromeArgs({ port, userDataDir, platform = process.platform }) {
  const args = [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--disable-extensions",
  ];
  if (platform === "linux") {
    args.push("--no-sandbox");
  }
  return args;
}

/**
 * Format a single scenario line as PASS/FAIL/SKIP <name> (<ms> ms) <detail>.
 */
export function formatScenarioLine(result) {
  const status = result.skipped ? "SKIP" : result.ok ? "PASS" : "FAIL";
  const ms = Math.round(Number(result.ms) || 0);
  const detail = result.detail ? ` ${result.detail}` : "";
  return `${status} ${result.name} (${ms} ms)${detail}`;
}

/**
 * Format the final "N/M scenarios passed" summary line (noting skipped count when applicable).
 */
export function formatReportSummary(results = []) {
  const ran = results.filter((r) => !r.skipped);
  const passed = ran.filter((r) => r.ok).length;
  const skipped = results.length - ran.length;
  if (skipped > 0) {
    return `${passed}/${ran.length} scenarios passed (${skipped} skipped)`;
  }
  return `${passed}/${results.length} scenarios passed`;
}

/**
 * Format all scenario lines followed by the summary line.
 */
export function formatReportText(results = []) {
  const lines = results.map(formatScenarioLine);
  lines.push("", formatReportSummary(results));
  return lines.join("\n");
}

/**
 * Build the JSON-serializable e2e-report.json structure from scenario results.
 */
export function buildReport({ baseUrl, apiUrl, startedAt, durationMs, results = [] }) {
  const scenarios = results.map((r) => {
    const skipped = Boolean(r.skipped);
    const ok = skipped ? true : Boolean(r.ok);
    const status = skipped ? "SKIPPED" : ok ? "PASS" : "FAIL";
    return {
      name: String(r.name),
      status,
      ok,
      skipped,
      ms: Math.round(Number(r.ms) || 0),
      detail: String(r.detail ?? ""),
      consoleErrors: Array.isArray(r.consoleErrors) ? r.consoleErrors : [],
    };
  });
  const ran = scenarios.filter((s) => !s.skipped);
  const passed = ran.filter((s) => s.ok).length;
  const failed = ran.filter((s) => !s.ok).length;
  const skipped = scenarios.length - ran.length;
  return {
    baseUrl,
    apiUrl,
    startedAt,
    durationMs: Math.round(Number(durationMs) || 0),
    passed,
    failed,
    skipped,
    total: scenarios.length,
    ok: failed === 0,
    scenarios,
  };
}
