import test from "node:test";
import assert from "node:assert/strict";
import { invalidate, peek, put, revalidate, scope } from "./cache.ts";

test("fresh values are served, stale ones are not, invalidate drops by prefix", () => {
  put("books:a:list", [1, 2], 1000);
  assert.deepEqual(peek("books:a:list", 500, 1400), [1, 2]);
  assert.equal(peek("books:a:list", 500, 1600), undefined);
  put("books:a:one", 1); put("tally:a:list", 2);
  invalidate("books:");
  assert.equal(peek("books:a:one"), undefined);
  assert.equal(peek("tally:a:list"), 2);
});

test("revalidate shows the cache first, then the network answer", async () => {
  put("k:x", "old");
  const seen: [string, boolean][] = [];
  await revalidate("k:x", async () => "new", (v, c) => seen.push([v, c]));
  assert.deepEqual(seen, [["old", true], ["new", false]]);
  const cold: [string, boolean][] = [];
  invalidate("k:");
  await revalidate("k:x", async () => "fresh", (v, c) => cold.push([v, c]));
  assert.deepEqual(cold, [["fresh", false]]);
});

test("a token scope is stable, short and differs per token", () => {
  assert.equal(scope("abc.def.ghi"), scope("abc.def.ghi"));
  assert.notEqual(scope("abc.def.ghi"), scope("abc.def.ghj"));
  assert.ok(scope("abc.def.ghi").length <= 8);
});
