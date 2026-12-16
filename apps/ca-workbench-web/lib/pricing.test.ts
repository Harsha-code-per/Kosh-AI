import test from "node:test";
import assert from "node:assert/strict";
import { planFor, PRICING_TEXT } from "./pricing.ts";

test("a CA gets the cheapest plan for their client count", () => {
  assert.deepEqual([1, 5, 6, 30, 31, 100, 101, 140].map(n => [planFor(n).id, planFor(n).monthly]), [
    ["starter", 0], ["starter", 0], ["practice", 999], ["practice", 999], ["firm", 2499], ["firm", 2499], ["firm", 2524], ["firm", 3499]]);
  assert.equal(planFor(0).id, "starter");
});

test("pricing text has the same keys in every language", () => {
  const shape = (o: object): string => JSON.stringify(Object.keys(o).sort().map(k => [k, typeof (o as Record<string, unknown>)[k] === "object" ? shape((o as Record<string, object>)[k]) : typeof (o as Record<string, unknown>)[k]]));
  assert.equal(shape(PRICING_TEXT.hi), shape(PRICING_TEXT.en));
  assert.equal(shape(PRICING_TEXT.kn), shape(PRICING_TEXT.en));
});
