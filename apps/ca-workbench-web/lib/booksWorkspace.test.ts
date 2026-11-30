import assert from "node:assert/strict";
import test from "node:test";
import type { Conversion } from "./booksApi.ts";
import { booksEmptyState, booksStatus, readBooksWorkspace, savedBooksCachePrefix, writeBooksWorkspace, type BooksWorkspace } from "./booksWorkspace.ts";
import { peek, put, scope } from "./cache.ts";
import { clearToken, setToken } from "./tallyFlow.ts";

const result: Conversion = {
  statements: {}, journal: [], ledgers: {}, trial_balance: { balanced: true, rows: [] },
  crosscheck: {}, counts: {}, questions: [], warnings: [], errors: [],
};

const workspace: BooksWorkspace = {
  form: {
    name: "Workshop", entity_type: "business", period_start: "2026-04-01", period_end: "2027-03-31",
    opening: { prepaid_expenses: [{ head: "Rent", amount: "1,000.00" }] }, closing: {},
    entries: [{ date: "2026-04-04", description: "Unfinished entry", receipt: "" }],
  },
  csv: "date,description",
  report: { result, entity: "business", convertedAt: new Date(2026, 4, 2, 9, 5).getTime() },
};

function tabStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: key => data.get(key) ?? null,
    key: index => [...data.keys()][index] ?? null,
    removeItem: key => { data.delete(key); },
    setItem: (key, value) => { data.set(key, value); },
  };
}

test("restores a draft and last conversion only in the matching session scope", () => {
  const storage = tabStorage();
  writeBooksWorkspace(storage, "signed-in-token", workspace);
  assert.deepEqual(readBooksWorkspace(storage, "signed-in-token"), workspace);
  assert.equal(readBooksWorkspace(storage, "other-token"), undefined);
  assert.equal(readBooksWorkspace(storage, ""), undefined);
});

test("keeps the draft when the report exceeds the storage limit", () => {
  const storage = tabStorage();
  writeBooksWorkspace(storage, "", workspace);
  writeBooksWorkspace(storage, "", {
    ...workspace, report: { result: { ...result, warnings: ["x".repeat(1_000_000)] }, entity: "business", convertedAt: 0 },
  });
  const { report, ...draft } = workspace;
  assert.deepEqual(readBooksWorkspace(storage, ""), draft);
});

test("ignores corrupted or blocked session storage", () => {
  const storage = tabStorage();
  writeBooksWorkspace(storage, "", workspace);
  storage.setItem(storage.key(0)!, "{");
  assert.equal(readBooksWorkspace(storage, ""), undefined);
  const blocked = { ...storage, setItem() { throw new Error("Blocked"); } };
  assert.doesNotThrow(() => writeBooksWorkspace(blocked, "", workspace));
});

test("clears the Books workspace on sign-out while preserving unrelated storage", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const storage = tabStorage();
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: storage });
  try {
    setToken("signed-in-token");
    storage.setItem("unrelated", "value");
    writeBooksWorkspace(storage, "signed-in-token", workspace);
    const listKey = savedBooksCachePrefix + scope("signed-in-token");
    put(listKey, []);
    clearToken();
    assert.equal(readBooksWorkspace(storage, "signed-in-token"), undefined);
    assert.equal(peek(listKey), undefined);
    assert.equal(storage.getItem("unrelated"), "value");
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "sessionStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

test("formats the Notebook status and selects a single empty-state action", () => {
  assert.equal(booksStatus(0), "Notebook: 0 lines · Not converted yet");
  assert.equal(booksStatus(1, workspace.report?.convertedAt), "Notebook: 1 line · Converted at 09:05");
  assert.equal(booksEmptyState(undefined)?.href, "/books");
  assert.equal(booksEmptyState(workspace.report), null);
});
