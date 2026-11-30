import test from "node:test";
import assert from "node:assert/strict";
import { NAV_GROUPS, initials, isNavActive, readCollapsed, writeCollapsed } from "./sidebar.ts";

test("clients stays active on a client record and nothing else claims the home route", () => {
  assert.equal(isNavActive("/", "/"), true);
  assert.equal(isNavActive("/clients/ca-001", "/"), true);
  assert.equal(isNavActive("/books", "/"), false);
  assert.equal(isNavActive("/books", "/books"), true);
  assert.equal(isNavActive("/owner", "/impact"), false);
});

test("every destination appears once", () => {
  const hrefs = NAV_GROUPS.flatMap(group => group.items.map(item => item.href));
  assert.deepEqual(hrefs, ["/", "/books", "/tally", "/owner", "/impact"]);
});

test("initials handle one name, two names, extra spaces, scripts and empty", () => {
  assert.equal(initials("Demo Admin"), "DA");
  assert.equal(initials("  priya  "), "P");
  assert.equal(initials("Anil Kumar Rao"), "AK");
  assert.equal(initials("ಲೋಹಿತ್ ಕೆ"), "ಲಕ");
  assert.equal(initials(""), "?");
});

test("collapsed preference round-trips and survives broken storage", () => {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  assert.equal(readCollapsed(store), false);
  writeCollapsed(store, true);
  assert.equal(readCollapsed(store), true);
  writeCollapsed(store, false);
  assert.equal(readCollapsed(store), false);
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(readCollapsed(broken), false);
  assert.doesNotThrow(() => writeCollapsed(broken, true));
  assert.equal(readCollapsed(undefined), false);
});
