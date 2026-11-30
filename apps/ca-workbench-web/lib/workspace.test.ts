import assert from "node:assert/strict";
import test from "node:test";
import { clearToken, getToken, setToken } from "./tallyFlow.ts";
import { debouncedWriter, MAX_WORKSPACE_JSON, scopeKey, workspaceApi, workspaceHydration } from "./workspace.ts";
import { readWorkspacePref, workspaceTabKeys, writeWorkspacePref, type WorkspacePref } from "./workspacePrefs.ts";
import { WORKSPACE_TEXT } from "./workspaceText.ts";

test("workspace API sends authenticated CRUD requests with the documented payload", async () => {
  const info = { doc_id: "run:latest", updated_at: "2026-11-30T06:30:00Z", size_bytes: 12 };
  const data = { items: ["invoice"] };
  const document = { doc_id: info.doc_id, updated_at: info.updated_at, kind: "import_run", data };
  const requests: { path: string; options?: RequestInit }[] = [];
  const api = workspaceApi("session", async (input, options) => {
    requests.push({ path: String(input), options });
    if (options?.method === "DELETE") return new Response(null, { status: 204 });
    if (options?.method === "PUT") return Response.json(info);
    return Response.json(input === "/api/v1/workspace/import_run" ? { docs: [info] } : document);
  });
  assert.deepEqual(await api.list("import_run"), [info]);
  assert.deepEqual(await api.get("import_run", info.doc_id), document);
  assert.deepEqual(await api.put("import_run", info.doc_id, data), info);
  assert.equal(await api.remove("import_run", info.doc_id), undefined);
  assert.deepEqual(requests.map(({ path, options }) => [path, options?.method]), [
    ["/api/v1/workspace/import_run", "GET"],
    ["/api/v1/workspace/import_run/run%3Alatest", "GET"],
    ["/api/v1/workspace/import_run/run%3Alatest", "PUT"],
    ["/api/v1/workspace/import_run/run%3Alatest", "DELETE"],
  ]);
  for (const { options } of requests) assert.equal(new Headers(options?.headers).get("Authorization"), "Bearer session");
  assert.deepEqual(JSON.parse(String(requests[2].options?.body)), { data });
});

test("workspace maps HTTP errors, and blocks oversized JSON without calling fetch", async () => {
  let calls = 0;
  const guarded = workspaceApi("session", async () => { calls++; return new Response(null, { status: 413 }); });
  await assert.rejects(guarded.put("import_run", "latest", { rows: "a".repeat(MAX_WORKSPACE_JSON) }), { key: "tooLarge" });
  await assert.rejects(guarded.put("import_run", "latest", { rows: "ಕ".repeat(650_000) }), { key: "tooLarge" });
  assert.equal(calls, 0);
  await assert.rejects(guarded.put("import_run", "latest", {}), { key: "tooLarge" });
  assert.equal(calls, 1);
  for (const [status, key] of [[401, "signIn"], [403, "forbidden"], [409, "limit"], [422, "invalid"]] as const) {
    const api = workspaceApi("session", async () => Response.json({ detail: "internal detail" }, { status }));
    await assert.rejects(api.put("notice", "tracker", { items: [] }), { key, message: key });
  }
  assert.equal(await workspaceApi("session", async () => new Response(null, { status: 404 })).get("notice", "tracker"), null);
  await assert.rejects(workspaceApi("", async () => { assert.fail("authenticated requests need a token"); }).list("notice"), { key: "signIn" });
  await assert.rejects(workspaceApi("session", async () => { throw new Error("offline"); }).get("notice", "tracker"), { key: "offline" });
});

test("workspace hydration restores an empty tab, preserves differing edits and ignores JSON object key order", () => {
  const saved = { items: [{ id: 1, due: "2026-12-01" }] };
  assert.equal(workspaceHydration(undefined, saved), "restore");
  assert.equal(workspaceHydration({ items: [{ due: "2026-12-01", id: 1 }] }, saved), "same");
  assert.equal(workspaceHydration({ items: [] }, saved), "conflict");
  assert.equal(workspaceHydration({ items: [{ id: 1, due: "2026-12-02" }] }, saved), "conflict");
  assert.equal(workspaceHydration(saved, undefined), "missing");
});

test("the trailing writer coalesces edits and flushes the latest write in order", async () => {
  const seen: number[] = [];
  let finish!: () => void;
  const first = new Promise<void>(resolve => { finish = resolve; });
  const writer = debouncedWriter<number>(async value => {
    seen.push(value);
    if (value === 2) await first;
  });
  writer.schedule(1);
  writer.schedule(2);
  assert.deepEqual(seen, []);
  const writing = writer.flush();
  await Promise.resolve();
  await Promise.resolve();
  writer.schedule(3);
  writer.schedule(4);
  const flushed = writer.flush();
  assert.deepEqual(seen, [2]);
  finish();
  await Promise.all([writing, flushed]);
  writer.schedule(5);
  writer.cancel();
  await writer.flush();
  assert.deepEqual(seen, [2, 4]);
});

test("the 800 ms delay restarts when an edit arrives", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const seen: string[] = [];
  const writer = debouncedWriter<string>(async value => { seen.push(value); });
  writer.schedule("first");
  t.mock.timers.tick(400);
  writer.schedule("last");
  t.mock.timers.tick(799);
  await Promise.resolve();
  assert.deepEqual(seen, []);
  t.mock.timers.tick(1);
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(seen, ["last"]);
});

test("workspace opt-ins default off, are scoped to the token and clear on sign-out", t => {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, name, { configurable: true, value: {
      get length() { return values.size; },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    } });
    t.after(() => { if (original) Object.defineProperty(globalThis, name, original); else Reflect.deleteProperty(globalThis, name); });
  }
  const prefs: WorkspacePref[] = ["saveImports", "saveNotices", "saveMsme", "saveCash"];
  const token = "staff-token";
  setToken(token);
  assert.notEqual(scopeKey(token), scopeKey("another-token"));
  for (const pref of prefs) {
    assert.equal(readWorkspacePref(token, pref), false);
    writeWorkspacePref(token, pref, true);
    assert.equal(readWorkspacePref(token, pref), true);
    assert.equal(readWorkspacePref("another-token", pref), false);
  }
  writeWorkspacePref(token, "saveCash", false);
  assert.equal(readWorkspacePref(token, "saveCash"), false);
  writeWorkspacePref("another-token", "saveCash", true);
  const tabKeys = [...Object.values(workspaceTabKeys), workspaceTabKeys.noticeChecks + "digest"];
  for (const key of tabKeys) sessionStorage.setItem(key, "data");
  localStorage.setItem("theme", "dark");
  clearToken();
  assert.equal(getToken(), "");
  for (const pref of prefs) assert.equal(readWorkspacePref(token, pref), false);
  for (const key of tabKeys) assert.equal(sessionStorage.getItem(key), null);
  assert.equal(localStorage.getItem("theme"), "dark");
  assert.equal(readWorkspacePref("another-token", "saveCash"), true);

  setToken(token);
  sessionStorage.setItem(workspaceTabKeys.notices, "private tracker");
  writeWorkspacePref(token, "saveNotices", true);
  setToken("another-token");
  assert.equal(sessionStorage.getItem(workspaceTabKeys.notices), null);
  assert.equal(readWorkspacePref(token, "saveNotices"), false);
});

test("workspace English, Hindi and Kannada have the same nonempty keys", () => {
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(WORKSPACE_TEXT[lang]).sort(), Object.keys(WORKSPACE_TEXT.en).sort());
    for (const value of Object.values(WORKSPACE_TEXT[lang])) assert.ok(value.trim());
  }
});
