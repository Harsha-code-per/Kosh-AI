#!/usr/bin/env node
/**
 * Automated end-to-end browser and API suite for Kosh AI using Node 22+ built-ins and CDP.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import {
  EXPECTED_SAMPLE_COUNTS,
  buildChromeArgs,
  buildReport,
  filterConsoleErrors,
  formatReportSummary,
  formatScenarioLine,
  parseArgs,
  resolveChromePath,
} from "./e2e_lib.mjs";

const USAGE = `Usage: node scripts/e2e_browser.mjs [options]

Options:
  --base-url <url>     Workbench URL (env: BASE_URL, default: https://kosh-ai-web.vercel.app)
  --api-url <url>      API URL (env: API_URL, default: https://kosh-ai-api.vercel.app)
  --chrome-path <path> Chrome/Chromium executable path (env: CHROME_PATH)
  --report <path>      Output JSON report path (env: E2E_REPORT_PATH, default: e2e-report.json)
  --timeout-ms <ms>    Per-scenario timeout in ms (default: 90000)
  -h, --help           Show this help
`;

function sleep(ms, signal) {
  if (signal?.aborted) return Promise.reject(signal.reason ?? new Error("Aborted"));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(signal.reason ?? new Error("Aborted"));
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 25_000) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal;
  const response = await fetch(url, {
    ...options,
    signal,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { response, text, json };
}

async function waitForPageTarget(port, childState) {
  const deadline = Date.now() + 20_000;
  let versionOk = false;

  while (Date.now() < deadline) {
    if (childState.exited) {
      throw new Error(
        `Chrome exited early (code=${childState.code}, signal=${childState.signal}): ${childState.stderr.slice(-1500)}`,
      );
    }
    if (!versionOk) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/version`, {
          signal: AbortSignal.timeout(1_500),
        });
        if (res.ok) versionOk = true;
      } catch {
        await sleep(100);
        continue;
      }
    }

    try {
      const listRes = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(1_500),
      });
      if (listRes.ok) {
        const targets = await listRes.json();
        const pageTarget = Array.isArray(targets)
          ? targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl)
          : null;
        if (pageTarget) return pageTarget.webSocketDebuggerUrl;
      }
      // Fallback if Chrome opened without an initial page target.
      const createRes = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {
        method: "PUT",
        signal: AbortSignal.timeout(1_500),
      });
      if (createRes.ok) {
        const created = await createRes.json();
        if (created?.webSocketDebuggerUrl) return created.webSocketDebuggerUrl;
      }
    } catch {
      // Retry until deadline.
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for Chrome DevTools target on port ${port}. ${childState.stderr.slice(-800)}`);
}

async function launchBrowser(chromePath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "kosh-e2e-"));
  const port = await getFreePort();
  const args = buildChromeArgs({ port, userDataDir });
  const child = spawn(chromePath, args, { stdio: ["ignore", "pipe", "pipe"] });
  const childState = { exited: false, code: null, signal: null, stderr: "" };
  let wsRef = null;
  let closed = false;

  const appendStderr = (chunk) => {
    childState.stderr = (childState.stderr + String(chunk)).slice(-4000);
  };
  child.stderr?.on("data", appendStderr);
  child.stdout?.on("data", appendStderr);

  const exitPromise = new Promise((resolve) => {
    child.once("exit", (code, signal) => {
      childState.exited = true;
      childState.code = code;
      childState.signal = signal;
      resolve();
    });
  });

  async function close() {
    if (closed) return;
    closed = true;
    try {
      wsRef?.close();
    } catch {
      // Ignore WebSocket close errors.
    }
    if (!childState.exited) {
      try {
        child.kill("SIGTERM");
      } catch {
        // Ignore kill error if process already gone.
      }
      await Promise.race([exitPromise, sleep(2_000)]);
      if (!childState.exited) {
        try {
          child.kill("SIGKILL");
        } catch {
          // Ignore kill error.
        }
        await Promise.race([exitPromise, sleep(1_000)]);
      }
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // Best-effort temp profile cleanup.
    }
  }

  try {
    const wsUrl = await waitForPageTarget(port, childState);
    return {
      wsUrl,
      setWebSocket(ws) {
        wsRef = ws;
      },
      close,
    };
  } catch (err) {
    await close();
    throw err;
  }
}

async function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  await new Promise((resolve, reject) => {
    const onOpen = () => {
      cleanup();
      resolve();
    };
    const onError = (event) => {
      cleanup();
      reject(new Error(`CDP WebSocket error connecting to ${wsUrl}: ${event?.message || "connection failed"}`));
    };
    const onClose = () => {
      cleanup();
      reject(new Error(`CDP WebSocket closed before opening (${wsUrl})`));
    };
    function cleanup() {
      ws.removeEventListener("open", onOpen);
      ws.removeEventListener("error", onError);
      ws.removeEventListener("close", onClose);
    }
    ws.addEventListener("open", onOpen);
    ws.addEventListener("error", onError);
    ws.addEventListener("close", onClose);
  });

  function rejectAllPending(reason) {
    for (const [id, entry] of pending) {
      pending.delete(id);
      entry.reject(reason);
    }
  }

  ws.addEventListener("message", (event) => {
    let msg;
    try {
      msg = JSON.parse(String(event.data));
    } catch {
      return;
    }
    if (msg.id !== undefined) {
      const entry = pending.get(msg.id);
      if (!entry) return;
      pending.delete(msg.id);
      if (msg.error) {
        entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message} (${msg.error.code})`));
      } else {
        entry.resolve(msg.result);
      }
    } else if (msg.method) {
      const set = listeners.get(msg.method);
      if (set) {
        for (const handler of [...set]) handler(msg.params || {});
      }
    }
  });

  ws.addEventListener("close", () => {
    rejectAllPending(new Error("CDP WebSocket closed"));
  });
  ws.addEventListener("error", () => {
    rejectAllPending(new Error("CDP WebSocket errored"));
  });

  function on(method, handler) {
    let set = listeners.get(method);
    if (!set) {
      set = new Set();
      listeners.set(method, set);
    }
    set.add(handler);
    return () => set.delete(handler);
  }

  function once(method, timeoutMs = 20_000, signal) {
    let unsub = () => {};
    let timer;
    let onAbort;
    const promise = new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? new Error("Aborted"));
        return;
      }
      unsub = on(method, (params) => {
        done();
        resolve(params);
      });
      timer = setTimeout(() => {
        done();
        reject(new Error(`Timed out waiting for CDP event ${method} (${timeoutMs} ms)`));
      }, timeoutMs);
      onAbort = () => {
        done();
        reject(signal.reason ?? new Error("Aborted"));
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      function done() {
        clearTimeout(timer);
        unsub();
        signal?.removeEventListener("abort", onAbort);
      }
    });
    promise.cancel = () => {
      clearTimeout(timer);
      unsub();
      if (onAbort) signal?.removeEventListener("abort", onAbort);
    };
    return promise;
  }

  function send(method, params = {}, signal) {
    if (signal?.aborted) return Promise.reject(signal.reason ?? new Error("Aborted"));
    if (ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`Cannot send ${method}: CDP WebSocket is not open`));
    }
    const id = nextId++;
    return new Promise((resolve, reject) => {
      let settled = false;
      const onAbort = () => {
        if (settled) return;
        settled = true;
        pending.delete(id);
        reject(signal.reason ?? new Error("Aborted"));
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      pending.set(id, {
        method,
        resolve(val) {
          if (settled) return;
          settled = true;
          signal?.removeEventListener("abort", onAbort);
          resolve(val);
        },
        reject(err) {
          if (settled) return;
          settled = true;
          signal?.removeEventListener("abort", onAbort);
          reject(err);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await Promise.all([
    send("Page.enable"),
    send("Runtime.enable"),
    send("Log.enable"),
    send("Network.enable"),
  ]);

  let capturedErrors = [];
  const formatRemoteArg = (arg) => {
    if (!arg) return "";
    if (arg.value !== undefined) return String(arg.value);
    return arg.description || arg.type || "";
  };

  on("Runtime.exceptionThrown", (params) => {
    const details = params.exceptionDetails || {};
    capturedErrors.push({
      source: "Runtime.exceptionThrown",
      message: details.exception?.description || details.text || "Uncaught exception",
      url: details.url || "",
    });
  });

  on("Runtime.consoleAPICalled", (params) => {
    if (params.type !== "error") return;
    const text = (params.args || []).map(formatRemoteArg).filter(Boolean).join(" ");
    capturedErrors.push({
      source: "console.error",
      message: text || "console.error",
      url: params.stackTrace?.callFrames?.[0]?.url || "",
    });
  });

  on("Log.entryAdded", (params) => {
    const entry = params.entry || {};
    if (entry.level !== "error") return;
    capturedErrors.push({
      source: `Log.entryAdded(${entry.source || "unknown"})`,
      message: entry.text || "Log error",
      url: entry.url || "",
    });
  });

  return {
    ws,
    send,
    on,
    once,
    resetErrors() {
      capturedErrors = [];
    },
    snapshotErrors() {
      return [...capturedErrors];
    },
  };
}

function createPageContext(cdp, { baseUrl, apiUrl, signal }) {
  async function evalJs(expression, { awaitPromise = true, ignoreSignal = false } = {}) {
    const activeSignal = ignoreSignal ? undefined : signal;
    const res = await cdp.send(
      "Runtime.evaluate",
      { expression: typeof expression === "function" ? `(${expression.toString()})()` : expression, returnByValue: true, awaitPromise },
      activeSignal,
    );
    if (res?.exceptionDetails) {
      const details = res.exceptionDetails;
      throw new Error(details.exception?.description || details.text || "Runtime.evaluate exception");
    }
    return res?.result?.value;
  }

  function callJs(fn, ...args) {
    const serialized = args.map((arg) => JSON.stringify(arg)).join(", ");
    return evalJs(`(${fn.toString()})(${serialized})`);
  }

  async function waitFor(predicate, timeoutMs = 20_000, label = "condition") {
    const expression = typeof predicate === "function" ? `(${predicate.toString()})()` : String(predicate);
    const deadline = Date.now() + timeoutMs;

    while (true) {
      signal?.throwIfAborted();
      try {
        const value = await evalJs(expression);
        if (value) return value;
      } catch (err) {
        if (signal?.aborted) throw err;
        const msg = err instanceof Error ? err.message : String(err);
        if (!/Execution context was destroyed|Cannot find context/i.test(msg)) {
          throw err;
        }
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await sleep(Math.min(250, remaining), signal);
    }

    let snippet = "";
    let href = "";
    try {
      const info = await evalJs(
        `(() => ({
          href: location.href,
          snippet: (document.body?.innerText || document.documentElement?.textContent || "")
            .replace(/\\s+/g, " ")
            .trim()
            .slice(0, 300),
        }))()`,
        { ignoreSignal: true },
      );
      snippet = info?.snippet || "";
      href = info?.href || "";
    } catch {
      // Ignore secondary diagnostic failure.
    }
    throw new Error(`Timed out after ${timeoutMs} ms waiting for ${label} at ${href}; page text: ${JSON.stringify(snippet)}`);
  }

  async function navigate(url, { settleMs = 300, timeoutMs = 30_000 } = {}) {
    signal?.throwIfAborted();
    const loadWaiter = cdp.once("Page.loadEventFired", timeoutMs, signal);
    // Avoid unhandled rejection if navigate rejects or skips loadEventFired.
    loadWaiter.catch(() => {});

    const nav = await cdp.send("Page.navigate", { url }, signal);
    if (nav?.errorText && nav.errorText !== "net::ERR_ABORTED") {
      loadWaiter.cancel();
      throw new Error(`Navigation to ${url} failed: ${nav.errorText}`);
    }
    if (nav?.loaderId) {
      await loadWaiter;
    } else {
      loadWaiter.cancel();
    }
    await waitFor("document.readyState === 'complete'", timeoutMs, "document.readyState === 'complete'");
    if (settleMs > 0) await sleep(settleMs, signal);
  }

  async function setViewport(mode, { ignoreSignal = false } = {}) {
    const activeSignal = ignoreSignal ? undefined : signal;
    if (mode === "mobile") {
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        { width: 411, height: 891, deviceScaleFactor: 2, mobile: true },
        activeSignal,
      );
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true }, activeSignal);
    } else {
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false }, activeSignal);
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false },
        activeSignal,
      );
    }
  }

  async function clickButtonContaining(text, { scopeSelector = "body", timeoutMs = 15_000 } = {}) {
    return waitFor(
      `(() => {
        const root = document.querySelector(${JSON.stringify(scopeSelector)});
        if (!root) return false;
        const match = [...root.querySelectorAll("button")].find((btn) => {
          if (btn.disabled) return false;
          const style = getComputedStyle(btn);
          if (style.display === "none" || style.visibility === "hidden") return false;
          if (btn.getClientRects().length === 0) return false;
          return (btn.textContent || "").replace(/\\s+/g, " ").includes(${JSON.stringify(text)});
        });
        if (!match) return false;
        match.scrollIntoView({ block: "center" });
        match.click();
        return (match.textContent || "").replace(/\\s+/g, " ").trim();
      })()`,
      timeoutMs,
      `enabled button containing ${JSON.stringify(text)}`,
    );
  }

  async function setField(selector, value) {
    await waitFor(`document.querySelector(${JSON.stringify(selector)})?.matches(":enabled")`, 15_000, selector);
    await callJs((selector, value) => {
      const field = document.querySelector(selector);
      // Use the native setter so React sees the change to a controlled field.
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, value);
      field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    }, selector, value);
  }

  async function pressEscape() {
    await cdp.send(
      "Input.dispatchKeyEvent",
      {
        type: "rawKeyDown",
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27,
      },
      signal,
    );
    await cdp.send(
      "Input.dispatchKeyEvent",
      {
        type: "keyUp",
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27,
      },
      signal,
    );
  }

  return {
    baseUrl,
    apiUrl,
    signal,
    evalJs,
    callJs,
    waitFor,
    navigate,
    setViewport,
    clickButtonContaining,
    setField,
    pressEscape,
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Each demo role, its home, and how many sidebar links it should see (lib/access.ts decides; change both together).
const ROLES = {
  CA: { button: "Continue as CA", home: "/clients", links: 26, user: "Demo CA" },
  OWNER: { button: "Continue as business owner", home: "/owner", links: 13, user: "Demo business owner" },
};
// Pages only the other role may open; visiting one must send you to your own home.
const ONLY = { CA: ["/clients", "/import", "/reconcile", "/books", "/filing", "/vendors", "/impact", "/tally/setup"], OWNER: ["/owner", "/compliance/msme", "/cash/forecast", "/cash/loan-readiness"] };
const PUBLIC_PAGES = ["/", "/signin", "/signup", "/privacy", "/terms", "/reply/not-a-real-link"];

async function signedInRole(ctx) {
  try {
    return await ctx.evalJs(() => {
      if (!sessionStorage.getItem("taxsetu-tally-token")) return null;
      try { return JSON.parse(sessionStorage.getItem("taxsetu-session-user") || "null")?.role ?? null; } catch { return null; }
    });
  } catch {
    return null;
  }
}

async function ensureSignedIn(ctx, role = "CA") {
  const want = ROLES[role];
  if ((await signedInRole(ctx)) !== role) {
    await openSignIn(ctx);
    await ctx.clickButtonContaining(want.button, { timeoutMs: 25_000 });
    await ctx.waitFor(`location.pathname === ${JSON.stringify(want.home)}`, 30_000, `location.pathname === '${want.home}' after sign-in`);
  } else {
    await ctx.navigate(`${ctx.baseUrl}${want.home}`);
  }
  return ctx.waitFor(
    `(() => {
      const links = document.querySelectorAll("#app-sidebar nav.side-nav a.side-link");
      const user = (document.querySelector("#app-sidebar .side-user")?.textContent || "").replace(/\\s+/g, " ").trim();
      return links.length === ${want.links} && user.includes(${JSON.stringify(want.user)}) ? { count: links.length, user } : false;
    })()`,
    20_000,
    `${want.links} sidebar links and the ${want.user} user card`,
  );
}

async function openSignIn(ctx) {
  // Clear the current session on a public route before /signin can redirect it home.
  await ctx.navigate(`${ctx.baseUrl}/privacy`);
  await ctx.evalJs(() => sessionStorage.clear());
  await ctx.navigate(`${ctx.baseUrl}/signin`);
}

function waitForText(ctx, selector, text) {
  return ctx.waitFor(
    `document.querySelector(${JSON.stringify(selector)})?.innerText.includes(${JSON.stringify(text)})`,
    15_000,
    `${JSON.stringify(text)} in ${selector}`,
  );
}

async function waitForMainHeading(ctx, timeoutMs = 20_000) {
  return ctx.waitFor(
    () => {
      const h1 = document.querySelector("main h1");
      if (!h1) return false;
      const text = (h1.textContent || "").replace(/\s+/g, " ").trim();
      if (!text || /^(?:loading|checking)\b/i.test(text)) return false;
      const style = getComputedStyle(h1);
      if (style.display === "none" || style.visibility === "hidden") return false;
      if (h1.getClientRects().length === 0) return false;
      return text;
    },
    timeoutMs,
    "non-empty main h1",
  );
}

function normalizePath(pathname) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

async function scenarioPublicPages(ctx) {
  await ctx.setViewport("desktop");
  const pages = ["/", "/signin", "/privacy", "/terms"];
  for (const route of pages) {
    await ctx.navigate(`${ctx.baseUrl}${route}`);
    await ctx.waitFor(
      () =>
        [...document.querySelectorAll("h1")].some((el) => {
          const text = (el.textContent || "").trim();
          if (!text) return false;
          const style = getComputedStyle(el);
          return (
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            parseFloat(style.opacity || "1") > 0 &&
            el.getClientRects().length > 0
          );
        }),
      20_000,
      `visible h1 on ${route}`,
    );
  }
  return `verified ${pages.join(", ")}`;
}

async function scenarioDemoSignIn(ctx) {
  await ctx.setViewport("desktop");
  const seen = [];
  for (const role of ["OWNER", "CA"]) {
    await ctx.navigate(`${ctx.baseUrl}/signin`);
    await ctx.evalJs(() => { try { sessionStorage.clear(); } catch { /* storage blocked */ } });
    const info = await ensureSignedIn(ctx, role);
    seen.push(`${role}: ${info.count} sidebar links, "${info.user}"`);
  }
  return seen.join("; ");
}

/** Public navigation, role-only routes and role-specific controls on shared pages. */
async function scenarioRoleGuards(ctx) {
  await ctx.setViewport("desktop");
  await ctx.navigate(`${ctx.baseUrl}/signin`);
  await ctx.evalJs(() => { try { sessionStorage.clear(); } catch { /* storage blocked */ } });
  for (const route of PUBLIC_PAGES) {
    await ctx.navigate(`${ctx.baseUrl}${route}`, { settleMs: 400 });
    await ctx.waitFor(`(() => location.pathname === ${JSON.stringify(route)} && !!document.querySelector("h1, main p") && !document.querySelector("#app-sidebar"))()`,
      20_000, `${route} open signed out, with no sidebar`);
  }
  await ctx.navigate(`${ctx.baseUrl}/pricing`, { settleMs: 400 });
  await ctx.waitFor(`location.pathname === "/" && location.hash === "#pricing" && !document.querySelector("#app-sidebar")`, 20_000, "/pricing opens the pricing section of the landing page");
  for (const route of [...ONLY.CA.slice(0, 2), ...ONLY.OWNER.slice(0, 2)]) {
    await ctx.navigate(`${ctx.baseUrl}${route}`);
    await ctx.waitFor(`location.pathname === "/signin"`, 20_000, `${route} signed out redirects to /signin`);
  }
  let checked = 0;
  const sharedPages = [
    ["/compliance/calendar", "Compliance deadline calendar", "My GST due dates", "#late-fee-heading"],
    ["/compliance/notices", "GST notice assistant", "My GST notices", "#notice-text"],
    ["/tally/approvals", "Tally approvals", "Bills waiting for you", "#review-title"],
    ["/audit", "Audit trail", "My business activity", "button", "Verify chain now"],
  ];
  for (const [role, other] of [["CA", "OWNER"], ["OWNER", "CA"]]) {
    await ensureSignedIn(ctx, role);
    for (const route of ONLY[other]) {
      await ctx.navigate(`${ctx.baseUrl}${route}`);
      await ctx.waitFor(`location.pathname === ${JSON.stringify(ROLES[role].home)}`, 20_000, `${role} opening ${route} is sent to ${ROLES[role].home}`);
      checked += 1;
    }
    for (const [route, caHeading, ownerHeading, staffControl, label] of sharedPages) {
      await ctx.navigate(`${ctx.baseUrl}${route}`);
      const heading = await waitForMainHeading(ctx);
      assert(heading === (role === "CA" ? caHeading : ownerHeading), `${role} saw "${heading}" on ${route}`);
      const hasStaffControl = `Array.from(document.querySelectorAll(${JSON.stringify(`main ${staffControl}`)}))
        .some(element => ${label ? `element.textContent.trim() === ${JSON.stringify(label)}` : "true"})`;
      if (role === "CA") await ctx.waitFor(hasStaffControl, 15_000, `staff control on ${route}`);
      else assert(!(await ctx.evalJs(hasStaffControl)), `Owner saw a staff-only control on ${route}`);
    }
  }
  return `${PUBLIC_PAGES.length} public pages and /pricing without sidebar; signed-out redirects; ${checked} wrong-role pages sent home; 4 shared pages checked per role`;
}

async function scenarioNavigation(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);

  const hrefs = await ctx.evalJs(() =>
    [...document.querySelectorAll("#app-sidebar nav.side-nav a.side-link")]
      .map((a) => a.getAttribute("href"))
      .filter(Boolean),
  );
  assert(hrefs.length === ROLES.CA.links, `Expected ${ROLES.CA.links} sidebar hrefs, got ${hrefs.length}`);
  // The pitch demo depends on this queue. A real client link on the demo firm must not replace it.
  await ctx.waitFor(() => document.querySelector("main")?.innerText.includes("returns for 80 clients"), 10_000, "the sample client queue on /clients");

  const timings = [];
  for (const href of hrefs) {
    const t0 = performance.now();
    const clicked = await ctx.callJs((targetHref) => {
      const links = [...document.querySelectorAll("#app-sidebar nav.side-nav a.side-link")];
      const link = links.find((a) => a.getAttribute("href") === targetHref);
      if (!link) return false;
      const list = link.closest(".side-list");
      if (list && list.hidden) {
        const groupBtn = link.closest(".side-group")?.querySelector(".side-heading-btn button");
        groupBtn?.click();
      }
      link.scrollIntoView({ block: "nearest" });
      link.click();
      return true;
    }, href);
    assert(clicked, `Sidebar link not found for href ${href}`);

    await ctx.waitFor(
      `(() => {
        const clean = (p) => (p.length > 1 ? p.replace(/\\/+$/, "") : p);
        const currentPath = clean(location.pathname);
        if (currentPath !== ${JSON.stringify(normalizePath(href))}) return false;
        const h1 = document.querySelector("main h1");
        if (!h1) return false;
        const heading = (h1.textContent || "").replace(/\\s+/g, " ").trim();
        if (!heading || /^(?:loading|checking)\\b/i.test(heading)) return false;
        const active = [...document.querySelectorAll('#app-sidebar nav.side-nav a.side-link[aria-current="page"]')];
        if (active.length !== 1) return false;
        const activeHref = active[0].getAttribute("href");
        const expectedActive = currentPath.startsWith("/clients/") ? "/clients" : currentPath;
        if (activeHref !== expectedActive) return false;
        return heading;
      })()`,
      20_000,
      `navigation and active link for ${href}`,
    );
    timings.push({ href, ms: Math.round(performance.now() - t0) });
  }

  const totalMs = timings.reduce((sum, item) => sum + item.ms, 0);
  const slowest = timings.reduce((best, item) => (item.ms > best.ms ? item : best), timings[0]);
  return `${timings.length}/${ROLES.CA.links} routes (avg ${Math.round(totalMs / timings.length)} ms, max ${slowest.ms} ms at ${slowest.href})`;
}

async function scenarioImportAndReconcile(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);
  await ctx.navigate(`${ctx.baseUrl}/import`);

  await ctx.waitFor(
    () => !document.body.innerText.includes("Sign in to reconcile"),
    15_000,
    "signed-in state on /import",
  );
  await ctx.clickButtonContaining("Use sample files");

  await ctx.waitFor(
    () => {
      const mainText = document.querySelector("main")?.innerText || "";
      const runBtn = [...document.querySelectorAll("main button")].find(
        (b) => !b.disabled && (b.textContent || "").includes("Run reconciliation"),
      );
      return mainText.includes("Invoices ready") && Boolean(runBtn);
    },
    20_000,
    "'Invoices ready' and enabled 'Run reconciliation' button",
  );

  await ctx.clickButtonContaining("Run reconciliation");
  await ctx.waitFor(() => location.pathname === "/reconcile", 30_000, "location.pathname === '/reconcile'");

  const result = await ctx.waitFor(
    () => {
      const tiles = [...document.querySelectorAll("main .summary .tile")].map((tile) => ({
        label: (tile.querySelector("span")?.textContent || "").trim(),
        value: (tile.querySelector("strong")?.textContent || "").trim(),
        sub: (tile.querySelector("small")?.textContent || "").trim(),
      }));
      const hasDownload = [...document.querySelectorAll("main button")].some((b) =>
        (b.textContent || "").includes("Download results CSV"),
      );
      if (tiles.length < 4 || !hasDownload) return false;
      return { tiles, hasDownload };
    },
    25_000,
    "reconciliation summary tiles and 'Download results CSV' button",
  );

  const byLabel = new Map(result.tiles.map((t) => [t.label, t]));
  const matchedTile = byLabel.get("Matched");
  const diffTile = byLabel.get("Differences");
  const missingTile = byLabel.get("Missing in 2B");
  const only2bTile = byLabel.get("Only in GSTR-2B");

  const exactMatch = matchedTile?.sub.match(/Exact\s+(\d+)/i);
  const fuzzyMatch = matchedTile?.sub.match(/Near match\s+(\d+)/i);
  const exactCount = exactMatch ? Number(exactMatch[1]) : NaN;
  const fuzzyCount = fuzzyMatch ? Number(fuzzyMatch[1]) : NaN;
  const diffCount = Number(diffTile?.value);
  const missingCount = Number(missingTile?.value);
  const only2bCount = Number(only2bTile?.value);

  assert(
    exactCount === EXPECTED_SAMPLE_COUNTS.exact,
    `Expected Exact=${EXPECTED_SAMPLE_COUNTS.exact}, got ${exactCount} (tile sub: ${JSON.stringify(matchedTile?.sub)})`,
  );
  assert(
    fuzzyCount === EXPECTED_SAMPLE_COUNTS.fuzzy,
    `Expected Near match=${EXPECTED_SAMPLE_COUNTS.fuzzy}, got ${fuzzyCount}`,
  );
  assert(
    diffCount === EXPECTED_SAMPLE_COUNTS.mismatch,
    `Expected Differences=${EXPECTED_SAMPLE_COUNTS.mismatch}, got ${diffCount}`,
  );
  assert(
    missingCount === EXPECTED_SAMPLE_COUNTS.missing2b,
    `Expected Missing in 2B=${EXPECTED_SAMPLE_COUNTS.missing2b}, got ${missingCount}`,
  );
  assert(
    only2bCount === EXPECTED_SAMPLE_COUNTS.onlyIn2b,
    `Expected Only in GSTR-2B=${EXPECTED_SAMPLE_COUNTS.onlyIn2b}, got ${only2bCount}`,
  );
  assert(result.hasDownload, "Missing 'Download results CSV' button");

  return `Exact ${exactCount}, Near match ${fuzzyCount}, Differences ${diffCount}, Missing in 2B ${missingCount}, Only in GSTR-2B ${only2bCount}`;
}

async function scenarioAskKosh(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);
  await ctx.navigate(`${ctx.baseUrl}/compliance/calendar`);
  await waitForMainHeading(ctx);

  await ctx.clickButtonContaining("Ask Kosh", { scopeSelector: ".ask-kosh-launch" });
  const chipText = await ctx.waitFor(
    () => {
      const dialog = document.querySelector("dialog.ask-kosh[open]");
      if (!dialog) return false;
      const chip = dialog.querySelector(".ask-kosh-starters button:not(:disabled)");
      if (!chip) return false;
      chip.click();
      return (chip.textContent || "").trim();
    },
    15_000,
    "open Ask Kosh dialog and first suggested chip",
  );

  const outcome = await ctx.waitFor(
    () => {
      const dialog = document.querySelector("dialog.ask-kosh[open]");
      if (!dialog) return false;
      const errEl = dialog.querySelector(".ask-kosh-error");
      if (errEl && errEl.textContent?.trim()) {
        return { error: errEl.textContent.trim() };
      }
      const ansEl = dialog.querySelector(".ask-kosh-answer");
      if (!ansEl) return false;
      const text = (ansEl.innerText || ansEl.textContent || "").replace(/\s+/g, " ").trim();
      if (!text) return false;
      return { text };
    },
    30_000,
    "Ask Kosh answer panel",
  );

  assert(!outcome.error, `Ask Kosh returned error: ${outcome.error}`);
  const hasContentMatch =
    /the screen shows|next due date|\b20\d{2}-\d{2}-\d{2}\b|\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2}\b/i.test(
      outcome.text,
    );
  assert(hasContentMatch, `Unexpected Ask Kosh answer text: ${JSON.stringify(outcome.text)}`);
  assert(outcome.text.includes("Figures used"), `Ask Kosh answer missing 'Figures used': ${JSON.stringify(outcome.text)}`);

  await ctx.pressEscape();
  await ctx.waitFor(() => !document.querySelector("dialog.ask-kosh")?.open, 10_000, "Ask Kosh dialog closed via Escape");

  return `chip "${chipText}" answered with Figures used and closed via Escape`;
}

async function scenarioLanguages(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx, "OWNER");
  await ctx.navigate(`${ctx.baseUrl}/owner`);
  await waitForMainHeading(ctx);

  await ctx.clickButtonContaining("हिंदी", { scopeSelector: "main" });
  const hiH1 = await ctx.waitFor(
    () => {
      const text = (document.querySelector("main h1")?.textContent || "").trim();
      return /[\u0900-\u097F]/.test(text) ? text : false;
    },
    10_000,
    "Hindi Devanagari h1 on /owner",
  );

  await ctx.clickButtonContaining("ಕನ್ನಡ", { scopeSelector: "main" });
  const knResult = await ctx.waitFor(
    () => {
      const h1Text = (document.querySelector("main h1")?.textContent || "").trim();
      if (!/[\u0C80-\u0CFF]/.test(h1Text)) return false;
      const sideLabels = [...document.querySelectorAll("#app-sidebar nav.side-nav .side-label")].map((el) =>
        (el.textContent || "").trim(),
      );
      const knLabel = sideLabels.find((label) => /[\u0C80-\u0CFF]/.test(label));
      if (!knLabel) return false;
      return { h1Text, knLabel };
    },
    10_000,
    "Kannada h1 and Kannada sidebar label",
  );

  await ctx.clickButtonContaining("English", { scopeSelector: "main" });
  const enH1 = await ctx.waitFor(
    () => {
      const text = (document.querySelector("main h1")?.textContent || "").trim();
      return text && !/[\u0900-\u097F\u0C80-\u0CFF]/.test(text) ? text : false;
    },
    10_000,
    "English h1 restored on /owner",
  );

  return `hi="${hiH1}", kn="${knResult.h1Text}" (sidebar "${knResult.knLabel}"), back to "${enH1}"`;
}

async function scenarioMobileOverflowAndDrawer(ctx) {
  await ctx.setViewport("mobile");
  try {
    await ensureSignedIn(ctx);
    await ctx.navigate(`${ctx.baseUrl}/clients`);
    await waitForMainHeading(ctx);

    await ctx.waitFor(
      () => {
        const bar = document.querySelector(".mobilebar");
        if (!bar) return false;
        const style = getComputedStyle(bar);
        return style.display !== "none" && style.visibility !== "hidden" && bar.getBoundingClientRect().height > 0;
      },
      15_000,
      "visible .mobilebar on mobile viewport",
    );

    const opened = await ctx.evalJs(() => {
      const btn = document.querySelector(".mobilebar-menu");
      if (!btn) return false;
      btn.click();
      return true;
    });
    assert(opened, "Missing .mobilebar-menu button on /");

    await ctx.waitFor(
      () => {
        const sidebar = document.querySelector('#app-sidebar[data-open="true"]');
        return Boolean(sidebar && sidebar.contains(document.activeElement));
      },
      10_000,
      "#app-sidebar[data-open='true'] with focus inside drawer",
    );

    await ctx.pressEscape();
    await ctx.waitFor(
      () => document.querySelector("#app-sidebar")?.getAttribute("data-open") === "false",
      10_000,
      "#app-sidebar closed via Escape",
    );

    const hrefs = await ctx.evalJs(() =>
      [...document.querySelectorAll("#app-sidebar nav.side-nav a.side-link")]
        .map((a) => a.getAttribute("href"))
        .filter(Boolean),
    );
    assert(hrefs.length === ROLES.CA.links, `Expected ${ROLES.CA.links} routes on mobile, got ${hrefs.length}`);

    const overflows = [];
    for (const href of hrefs) {
      await ctx.navigate(`${ctx.baseUrl}${href}`, { settleMs: 150 });
      await waitForMainHeading(ctx);
      const dims = await ctx.evalJs(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      if (dims.scrollWidth > dims.innerWidth + 1) {
        overflows.push(`${href} (scrollWidth=${dims.scrollWidth} > innerWidth+1=${dims.innerWidth + 1})`);
      }
    }
    assert(overflows.length === 0, `Horizontal overflow on mobile routes: ${overflows.join(", ")}`);

    return `${hrefs.length}/${ROLES.CA.links} routes within 411px width; mobile drawer opened and closed via Escape`;
  } finally {
    await ctx.setViewport("desktop", { ignoreSignal: true });
  }
}

/** The owner on a phone: every sidebar page is visible in the drawer (a fold saved by a CA must not hide one) and fits the screen. */
async function scenarioOwnerPhone(ctx) {
  await ctx.setViewport("mobile");
  try {
    await ctx.navigate(`${ctx.baseUrl}/signin`);
    await ctx.evalJs(() => { try { localStorage.setItem("kosh-nav-groups", JSON.stringify(["groupTally", "groupInsights"])); } catch { /* storage blocked */ } });
    await ensureSignedIn(ctx, "OWNER");
    await waitForMainHeading(ctx);
    await ctx.evalJs(() => document.querySelector(".mobilebar-menu")?.click());
    const shown = await ctx.waitFor(
      `(() => {
        const links = [...document.querySelectorAll('#app-sidebar[data-open="true"] nav.side-nav a.side-link')];
        const visible = links.filter((a) => a.getClientRects().length > 0);
        return links.length === ${ROLES.OWNER.links} && visible.length === links.length ? visible.map((a) => a.getAttribute("href")) : false;
      })()`,
      15_000,
      `all ${ROLES.OWNER.links} owner links visible in the phone drawer`,
    );
    await ctx.pressEscape();
    const overflows = [];
    for (const href of shown) {
      await ctx.navigate(`${ctx.baseUrl}${href}`, { settleMs: 150 });
      await waitForMainHeading(ctx);
      const dims = await ctx.evalJs(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
      if (dims.scrollWidth > dims.innerWidth + 1) overflows.push(`${href} (${dims.scrollWidth}px)`);
    }
    assert(overflows.length === 0, `Horizontal overflow on owner phone routes: ${overflows.join(", ")}`);
    return `${shown.length}/${ROLES.OWNER.links} owner pages visible in the drawer and within 411px`;
  } finally {
    await ctx.evalJs(() => { try { localStorage.removeItem("kosh-nav-groups"); } catch { /* storage blocked */ } }).catch(() => {});
    await ctx.setViewport("desktop", { ignoreSignal: true });
  }
}

async function scenarioAudit(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);
  await ctx.navigate(`${ctx.baseUrl}/audit`);
  await waitForMainHeading(ctx);

  await ctx.waitFor(
    () => {
      const text = document.querySelector("main")?.innerText || "";
      const btn = [...document.querySelectorAll("main button")].find(
        (b) => !b.disabled && (b.textContent || "").includes("Verify chain now"),
      );
      return text.includes("Chain status") && text.includes("Verified") && Boolean(btn);
    },
    25_000,
    "'Chain status', 'Verified', and enabled 'Verify chain now' button",
  );

  await ctx.clickButtonContaining("Verify chain now", { scopeSelector: "main" });
  await sleep(250, ctx.signal);

  await ctx.waitFor(
    () => {
      const text = document.querySelector("main")?.innerText || "";
      const btn = [...document.querySelectorAll("main button")].find(
        (b) => !b.disabled && (b.textContent || "").includes("Verify chain now"),
      );
      if (!btn) return false;
      if (text.includes("Broken") || text.includes("Could not verify")) {
        throw new Error(`Audit chain verification failed on page: ${text.slice(0, 250)}`);
      }
      return text.includes("Chain status") && text.includes("Verified");
    },
    25_000,
    "audit chain remaining 'Verified' after re-verification",
  );

  return "Chain status Verified before and after Verify chain now";
}

async function scenarioFirmClientLink(ctx) {
  const clientId = "00000000-0000-4000-8000-0000000000a2";
  const settings = `${ctx.baseUrl}/account/client-links`;
  const record = `${ctx.baseUrl}/clients/${clientId}`;
  const switcher = ".firm-client-header select";
  const option = `${switcher} option[value="${clientId}"]`;
  const status = "main .live-status";

  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);
  await ctx.navigate(settings);
  await waitForText(ctx, "main", "Your firm ID");
  const firmId = await ctx.evalJs(() => document.querySelector("main code").textContent.trim());
  assert(firmId !== clientId, "The firm and demo business must be separate tenants");

  // The demo starts with a pre-accepted link. Clear it through the UI before rehearsing consent.
  const priorAction = await ctx.evalJs(() => document.querySelector("main .tally-list button:last-child")?.textContent.trim());
  if (priorAction) {
    await ctx.clickButtonContaining(priorAction, { scopeSelector: "main .tally-list" });
    await waitForText(ctx, "main", "No invitations or links.");
  }
  const caToken = await ctx.evalJs(() => sessionStorage.getItem("taxsetu-tally-token"));
  async function assertAccessDenied() {
    const response = await fetch(`${ctx.baseUrl}/api/v1/firm-clients/current`, {
      headers: { Authorization: `Bearer ${caToken}`, "X-Client-Tenant": clientId },
      signal: ctx.signal,
    });
    assert(response.status === 403, `Scoped demo client read expected 403, got ${response.status}`);
  }

  const demo = await fetchJsonWithTimeout(`${ctx.apiUrl}/api/v1/auth/demo-info`, { signal: ctx.signal });
  assert(demo.response.ok && demo.json?.password, "Demo password missing from demo-info");
  async function signInAsClientOwner() {
    await openSignIn(ctx);
    await ctx.setField("#signin-user", "demo.owner");
    await ctx.setField("#signin-pass", demo.json.password);
    await ctx.clickButtonContaining("Sign in", { scopeSelector: "main form" });
    await ctx.waitFor(() => location.pathname === "/owner", 20_000, "linked demo owner signed in");
    await ctx.navigate(settings);
    await waitForText(ctx, "main", `Your business ID ${clientId}`);
  }

  await signInAsClientOwner();
  await ctx.setField("#counterpart-id", firmId);
  await ctx.clickButtonContaining("Send invitation", { scopeSelector: "main" });
  await waitForText(ctx, status, "Invitation sent.");
  await assertAccessDenied();

  await ensureSignedIn(ctx);
  await ctx.navigate(settings);
  await waitForText(ctx, "main .tally-list", "Invitation received");
  assert(!(await ctx.callJs(selector => !!document.querySelector(selector), option)), "Pending invitation appeared in the switcher");
  await ctx.clickButtonContaining("Accept", { scopeSelector: "main .tally-list" });
  await waitForText(ctx, status, "Invitation accepted.");
  await ctx.waitFor(`document.querySelector(${JSON.stringify(option)})?.textContent === "Demo client business"`,
    15_000, "accepted demo client in the header switcher");
  await ctx.setField(switcher, clientId);
  await ctx.waitFor(`location.href === ${JSON.stringify(record)}`, 15_000, "linked client route from header");
  await waitForText(ctx, "main h1", "Demo client business");
  await waitForText(ctx, "main", "GST registrations");
  await waitForText(ctx, "main", "Recent invoices");

  await signInAsClientOwner();
  await ctx.clickButtonContaining("Revoke link", { scopeSelector: "main .tally-list" });
  await waitForText(ctx, status, "Link revoked.");
  await waitForText(ctx, "main", "No invitations or links.");
  await assertAccessDenied();

  await ensureSignedIn(ctx);
  await ctx.navigate(record);
  await waitForText(ctx, "main", "You do not have access to this client.");
  assert(await ctx.callJs(selector => !document.querySelector(selector) && !document.querySelector("main h1"), option),
    "Revoked client still appeared in the switcher or record");
  return "Owner invited and revoked, CA accepted and opened the record, pending and revoked reads returned 403";
}

async function scenarioDemoHandoff(ctx) {
  await ctx.setViewport("desktop");
  await ensureSignedIn(ctx);
  await waitForText(ctx, "#today-title", "Do today");
  await waitForText(ctx, "#risk-title", "Most credit at risk");
  await waitForText(ctx, "#clients-title", "All clients");
  await ctx.setField("#client-search", "Lakshmi Textiles");
  await ctx.waitFor(() => {
    const matches = document.querySelectorAll(".client-rows .row-name a");
    if (matches.length !== 1 || matches[0].textContent !== "Lakshmi Textiles") return false;
    matches[0].click();
    return true;
  }, 15_000, "search result Lakshmi Textiles");
  await waitForText(ctx, "main h1", "Lakshmi Textiles");
  await ctx.clickButtonContaining("Missing in 2B", { scopeSelector: '[aria-labelledby="diff-title"]' });
  const invoice = await ctx.waitFor(() => {
    if (!document.querySelector(".diff-table")?.closest("section")
      ?.querySelector('.filters button[aria-pressed="true"]')?.textContent.includes("Missing in 2B")) return false;
    const row = [...document.querySelectorAll(".diff-table tbody tr")].find(row =>
      row.textContent.includes("Kaveri Supplies & Sons") && row.textContent.includes("Missing in 2B"));
    return row?.cells[1].childNodes[0].textContent.trim();
  }, 15_000, "Kaveri invoice missing from 2B");

  await ctx.navigate(`${ctx.baseUrl}/vendors`);
  await ctx.setField("#vendor-search", "Kaveri Supplies & Sons");
  await ctx.clickButtonContaining("Chase", { scopeSelector: 'tr:has(button[aria-label="Chase · Kaveri Supplies & Sons"])' });
  await ctx.waitFor(`document.querySelector('textarea[aria-labelledby="vendor-draft"]')?.value.includes(${JSON.stringify(invoice)})`,
    15_000, "supplier reminder includes the missing invoice");
  await waitForText(ctx, 'section[aria-labelledby="vendor-draft"]', "Copy reminder");

  await ctx.navigate(`${ctx.baseUrl}/tally/setup`);
  await ctx.clickButtonContaining("Connected", { scopeSelector: '[aria-labelledby="mode-title"]' });
  await ctx.setField('[aria-labelledby="setup-title"] input[placeholder="Exactly as shown in Tally"]', "Lakshmi Textiles");
  await waitForText(ctx, ".tally-status strong", "Lakshmi Textiles");
  await ctx.navigate(`${ctx.baseUrl}/tally`);
  // The script's text-entry backup works with the rules engine and needs no bill-reading service.
  const purchase = "Bought goods 50000 plus 18% GST from Gupta Traders";
  await ctx.clickButtonContaining(purchase, { scopeSelector: "main" });
  await ctx.clickButtonContaining("Understand this", { scopeSelector: "main" });
  await ctx.clickButtonContaining("Add to my batch", { scopeSelector: '[aria-labelledby="entry-title"]' });
  await waitForText(ctx, "main", "Review and send (1)");
  await ctx.navigate(`${ctx.baseUrl}/tally/approvals`);
  const review = '[aria-labelledby="review-title"]';
  await waitForText(ctx, review, "Debit ₹59,000.00 / Credit ₹59,000.00");
  await ctx.clickButtonContaining("Stage for approval", { scopeSelector: review });
  const hash = await ctx.waitFor(() => {
    const panel = document.querySelector('[aria-labelledby="review-title"] .tally-subpanel');
    const hash = panel?.querySelector("code.tally-code")?.textContent;
    return panel?.innerText.includes("Waiting for owner approval") && /^[a-f0-9]{64}$/.test(hash) ? hash : false;
  }, 20_000, "staged batch content hash and waiting status");

  await ensureSignedIn(ctx, "OWNER");
  await ctx.clickButtonContaining("हिंदी", { scopeSelector: "main" });
  try {
    await waitForText(ctx, 'main .owner[lang="hi"] .owner-business', "Lakshmi Textiles");
    await waitForText(ctx, "main .owner-suppliers", "Kaveri Supplies & Sons");
    assert(await ctx.evalJs(() => !!document.querySelector(".owner-sum .total dd") && !!document.querySelector(".owner-waiting .hatch")),
      "Owner home is missing GST payable or credit at risk");
    await ctx.navigate(`${ctx.baseUrl}/tally/approvals`);
    await waitForText(ctx, "main h1", "आपकी मंज़ूरी के लिए बिल");
    const batchIndex = await ctx.waitFor(`(() => {
      const panels = [...document.querySelectorAll('main section.panel')];
      const panel = panels.find(panel => panel.querySelector("code.tally-code")?.textContent === ${JSON.stringify(hash)});
      return panel ? [...panel.parentElement.children].indexOf(panel) + 1 : false;
    })()`, 20_000, "owner batch matching the CA's content hash");
    const batch = `main section.panel:nth-child(${batchIndex})`;
    await waitForText(ctx, `${batch} h2`, "Lakshmi Textiles");
    await waitForText(ctx, `${batch} li`, "Gupta Traders · ₹59,000.00");
    await waitForText(ctx, `${batch} .chip`, "आपके निर्णय का इंतज़ार है");
    await ctx.clickButtonContaining("मंज़ूर करें", { scopeSelector: batch });
    await ctx.waitFor(`(() => {
      const panel = document.querySelector(${JSON.stringify(batch)});
      return panel?.querySelector("code.tally-code")?.textContent === ${JSON.stringify(hash)}
        && panel.querySelector(".chip")?.textContent === "मंज़ूर" && !panel.querySelector(".tally-actions");
    })()`, 20_000, "the same batch approved by the owner");
  } finally {
    await ctx.evalJs(() => localStorage.setItem("kw-lang", "en"), { ignoreSignal: true });
  }
  return `Lakshmi Textiles 2B gap (${invoice}), supplier reminder, and owner approval for batch ${hash}`;
}

async function scenarioApiChecks({ baseUrl, apiUrl, signal }) {
  const details = [];

  // 1. GET /health
  const health = await fetchJsonWithTimeout(`${apiUrl}/health`, { signal });
  assert(health.response.status === 200, `GET /health expected 200, got ${health.response.status}`);
  assert(
    // production must run on Postgres with row-level security; an API on localhost may use the in-memory store
    health.json && health.json.ok === true &&
      ((health.json.store === "postgres" && health.json.bypass_rls === false) || (health.json.store === "memory" && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(apiUrl))),
    `Unexpected /health payload: ${health.text.slice(0, 200)}`,
  );
  details.push(`health ok/${health.json.store}`);

  // 2. Demo info + login
  const demoInfo = await fetchJsonWithTimeout(`${apiUrl}/api/v1/auth/demo-info`, { signal });
  assert(demoInfo.response.status === 200, `GET /api/v1/auth/demo-info expected 200, got ${demoInfo.response.status}`);
  assert(
    demoInfo.json && typeof demoInfo.json.enabled === "boolean",
    `Unexpected demo-info payload: ${demoInfo.text.slice(0, 200)}`,
  );

  if (demoInfo.json.enabled) {
    const login = await fetchJsonWithTimeout(`${apiUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: demoInfo.json.username,
        password: demoInfo.json.password,
      }),
      signal,
    });
    assert(login.response.status === 200, `POST /api/v1/auth/login expected 200, got ${login.response.status}`);
    assert(typeof login.json?.token === "string" && login.json.token.length > 0, "Login response missing token");
    details.push("demo login ok");
  } else {
    console.log("SKIP API demo login (demo-info enabled: false)");
    details.push("demo login skipped (disabled)");
  }

  // 3. Refusal also verifies the deployed workbench's API rewrite reaches the calendar route.
  const reqSignal = (ms = 25_000) =>
    signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);
  const unauth = await fetch(`${apiUrl}/api/v1/books`, { signal: reqSignal() });
  assert(
    unauth.status === 401 || unauth.status === 403,
    `GET /api/v1/books without auth expected 401 or 403, got ${unauth.status}`,
  );
  details.push(`unauth books ${unauth.status}`);
  const calendar = await fetch(`${baseUrl}/api/v1/compliance/calendar`, { signal: reqSignal() });
  assert(
    calendar.status === 401 || calendar.status === 403,
    `GET /api/v1/compliance/calendar through the workbench expected 401 or 403, got ${calendar.status}`,
  );
  details.push(`unauth calendar ${calendar.status}`);

  // 4. Workbench home x-content-type-options: nosniff
  const home = await fetch(`${baseUrl}/`, { redirect: "follow", signal: reqSignal() });
  assert(home.ok, `GET ${baseUrl}/ expected 2xx, got ${home.status}`);
  const xcto = home.headers.get("x-content-type-options")?.toLowerCase();
  assert(xcto === "nosniff", `Expected x-content-type-options: nosniff on ${baseUrl}/, got ${JSON.stringify(xcto)}`);
  details.push("x-content-type-options=nosniff");

  return details.join(", ");
}

async function probeDemoStatus(apiUrl) {
  try {
    const { response, json } = await fetchJsonWithTimeout(`${apiUrl}/api/v1/auth/demo-info`, {}, 15_000);
    if (response.ok && json && json.enabled === false) {
      return { disabled: true, reason: "Demo sign-in disabled (demo-info enabled=false)" };
    }
  } catch {
    // Let scenarios report real connectivity failures rather than falsely skipping.
  }
  return { disabled: false, reason: "" };
}

async function runScenarioWithTimeout(name, fn, { timeoutMs, cdp, baseUrl, apiUrl }) {
  const started = performance.now();
  const controller = new AbortController();
  let timer;
  cdp?.resetErrors();

  try {
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const err = new Error(`Scenario exceeded ${timeoutMs} ms timeout`);
        controller.abort(err);
        reject(err);
      }, timeoutMs);
    });

    const ctx = cdp ? createPageContext(cdp, { baseUrl, apiUrl, signal: controller.signal }) : { baseUrl, apiUrl, signal: controller.signal };
    const detail = await Promise.race([fn(ctx), timeoutPromise]);
    if (cdp) await sleep(100);
    const { errors } = cdp ? filterConsoleErrors(cdp.snapshotErrors()) : { errors: [] };
    if (errors.length > 0) {
      const formatted = errors.map((e) => `${e.source}: ${e.message}${e.url ? ` (${e.url})` : ""}`).join("; ");
      return {
        name,
        ok: false,
        skipped: false,
        ms: Math.round(performance.now() - started),
        detail: `${detail ? `${detail}; ` : ""}console errors: ${formatted}`,
        consoleErrors: errors,
      };
    }
    return {
      name,
      ok: true,
      skipped: false,
      ms: Math.round(performance.now() - started),
      detail: detail || "",
      consoleErrors: [],
    };
  } catch (err) {
    const { errors } = cdp ? filterConsoleErrors(cdp.snapshotErrors()) : { errors: [] };
    const message = err instanceof Error ? err.message : String(err);
    const errorSuffix = errors.length
      ? ` | console errors (${errors.length}): ${errors.map((e) => e.message).join("; ")}`
      : "";
    return {
      name,
      ok: false,
      skipped: false,
      ms: Math.round(performance.now() - started),
      detail: `${message}${errorSuffix}`,
      consoleErrors: errors,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2), process.env);
  if (args.help) {
    console.log(USAGE);
    return 0;
  }

  const startedAt = new Date().toISOString();
  const suiteStart = performance.now();
  const chromePath = resolveChromePath({ chromePath: args.chromePath, env: process.env });
  const browser = await launchBrowser(chromePath);

  const cleanupSignal = async () => {
    await browser.close();
    process.exit(130);
  };
  process.once("SIGINT", cleanupSignal);
  process.once("SIGTERM", cleanupSignal);

  const results = [];
  try {
    const cdp = await connectCdp(browser.wsUrl);
    browser.setWebSocket(cdp.ws);

    const demoStatus = await probeDemoStatus(args.apiUrl);
    const definitions = [
      { name: "1. [desktop] Public pages load", requiresDemo: false, useBrowser: true, fn: scenarioPublicPages },
      { name: "2. [desktop] Demo sign-in", requiresDemo: true, useBrowser: true, fn: scenarioDemoSignIn },
      { name: "3. [desktop] Navigation", requiresDemo: true, useBrowser: true, fn: scenarioNavigation },
      { name: "3b. [desktop] Role guards", requiresDemo: true, useBrowser: true, fn: scenarioRoleGuards },
      { name: "3c. [desktop] CA-to-owner demo handoff (#99)", requiresDemo: true, useBrowser: true, fn: scenarioDemoHandoff },
      { name: "4. [desktop] Import and reconcile", requiresDemo: true, useBrowser: true, fn: scenarioImportAndReconcile },
      { name: "5. [desktop] Ask Kosh", requiresDemo: true, useBrowser: true, fn: scenarioAskKosh },
      { name: "6. [desktop] Languages", requiresDemo: true, useBrowser: true, fn: scenarioLanguages },
      { name: "7. [mobile] Overflow and drawer", requiresDemo: true, useBrowser: true, fn: scenarioMobileOverflowAndDrawer },
      { name: "7b. [mobile] Owner on a phone", requiresDemo: true, useBrowser: true, fn: scenarioOwnerPhone },
      { name: "8. [desktop] Audit", requiresDemo: true, useBrowser: true, fn: scenarioAudit },
      { name: "8b. [desktop] Firm client link and revocation (#86)", requiresDemo: true, useBrowser: true, fn: scenarioFirmClientLink },
      { name: "9. API checks", requiresDemo: false, useBrowser: false, fn: scenarioApiChecks },
    ];

    for (const scenario of definitions) {
      let outcome;
      if (scenario.requiresDemo && demoStatus.disabled) {
        outcome = {
          name: scenario.name,
          ok: true,
          skipped: true,
          ms: 0,
          detail: demoStatus.reason,
          consoleErrors: [],
        };
      } else {
        outcome = await runScenarioWithTimeout(scenario.name, scenario.fn, {
          timeoutMs: args.scenarioTimeoutMs,
          cdp: scenario.useBrowser ? cdp : null,
          baseUrl: args.baseUrl,
          apiUrl: args.apiUrl,
        });
      }
      results.push(outcome);
      console.log(formatScenarioLine(outcome));
    }
  } finally {
    process.removeListener("SIGINT", cleanupSignal);
    process.removeListener("SIGTERM", cleanupSignal);
    await browser.close();
  }

  const durationMs = Math.round(performance.now() - suiteStart);
  const report = buildReport({
    baseUrl: args.baseUrl,
    apiUrl: args.apiUrl,
    startedAt,
    durationMs,
    results,
  });
  fs.writeFileSync(args.reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(`\n${formatReportSummary(results)}`);
  return report.ok ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.stack || err.message : String(err));
    process.exit(1);
  });
