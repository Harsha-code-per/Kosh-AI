import assert from "node:assert/strict";
import test from "node:test";
import { peek, put } from "./cache.ts";
import type { Batch, Draft } from "./tallyApi.ts";
import { emptyTallyDrafts, readTallyDrafts, tallyCachePrefix, tallyEmptyAction, tallyStatusText, writeTallyDrafts } from "./tallyDrafts.ts";
import { clearToken, setToken } from "./tallyFlow.ts";

const draft: Draft = {
  vtype: "Payment", date: "2026-11-01", party: "Rao", narration: "Rent", flags: [],
  lines: [{ ledger: "Rent", amount: "25000.00", side: "Dr" }, { ledger: "Bank Account", amount: "25000.00", side: "Cr" }],
};
const pending: Batch = {
  batch_id: "batch-1", status: "PENDING_APPROVAL", company: "Rao Traders", kind: "vouchers",
  sha256: "test-hash", summary: { count: 1, items: [] },
};

test("drafts round-trip by token and signing out removes the current workspace", () => {
  const storage = new Map<string, string>();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    key: (index: number) => [...storage.keys()][index] ?? null,
    get length() { return storage.size; },
  } });
  try {
    const saved = emptyTallyDrafts();
    saved.mode = "connected"; saved.modeChosen = true;
    saved.setup.company = "Rao Traders";
    saved.text = "Paid rent to Rao";
    saved.entry = { draft, questions: [], flags: [], interpretation: "Rent" };
    saved.billText = "Supplier invoice";
    saved.bill = { draft, questions: [], flags: [], extracted: { supplier_name: "Rao" } };
    saved.statement = { drafts: [draft], errors: [], skipped: 0, summary: {} };
    saved.remember = { 0: true };
    saved.batch = [draft];
    saved.selected = pending;
    writeTallyDrafts("owner-a", saved);
    writeTallyDrafts("", { ...emptyTallyDrafts(), text: "Demo" });
    assert.deepEqual(readTallyDrafts("owner-a"), saved);
    assert.deepEqual(readTallyDrafts("owner-b"), { ...emptyTallyDrafts(), mode: "connected" });      // a signed-in user starts Connected
    assert.equal(readTallyDrafts("").text, "Demo");

    put(tallyCachePrefix("owner-a") + "batches", [pending]);
    setToken("owner-a");
    clearToken();
    assert.deepEqual(readTallyDrafts("owner-a"), { ...emptyTallyDrafts(), mode: "connected" });
    assert.deepEqual(readTallyDrafts(""), emptyTallyDrafts());
    assert.equal(peek(tallyCachePrefix("owner-a") + "batches"), undefined);
    assert.equal(storage.size, 0);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "sessionStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

test("draft storage can be unavailable", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get() { throw new Error("Storage blocked"); } });
  try {
    assert.doesNotThrow(() => writeTallyDrafts("owner", emptyTallyDrafts()));
    assert.deepEqual(readTallyDrafts("owner"), { ...emptyTallyDrafts(), mode: "connected" });
    assert.doesNotThrow(() => clearToken("owner"));
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "sessionStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

test("status text counts pending items only and distinguishes loading from zero", () => {
  assert.deepEqual(tallyStatusText("demo", false, ""), {
    connection: "Demo", company: "No company set", approvals: "0 items waiting for approval",
    notice: "Nothing reaches your Tally until you approve it.",
  });
  assert.deepEqual(tallyStatusText("connected", true, "  Rao Traders  ", [pending, { ...pending, status: "APPROVED" }]), {
    connection: "Signed in", company: "Rao Traders", approvals: "1 item waiting for approval",
    notice: "Nothing reaches your Tally until you approve it.",
  });
  assert.equal(tallyStatusText("connected", true, "", [{ ...pending, summary: { count: 3, items: [] } }]).approvals, "3 items waiting for approval");
  assert.equal(tallyStatusText("connected", true, "").approvals, "Waiting for approval: \u2014");
  assert.equal(tallyStatusText("connected", false, "").connection, "Sign-in needed");
});

test("empty states point to the next action for the active mode", () => {
  assert.equal(tallyEmptyAction("approvals", "demo", false, "")?.href, "/tally");
  assert.equal(tallyEmptyAction("approvals", "connected", false, "")?.href, "/tally/setup#mode-title");
  assert.equal(tallyEmptyAction("connection", "demo", false, "Rao Traders")?.href, "/tally/setup#mode-title");
  assert.equal(tallyEmptyAction("connection", "connected", true, "  ")?.href, "/tally/setup#setup-title");
  assert.equal(tallyEmptyAction("connection", "connected", true, "Rao Traders"), null);
});
