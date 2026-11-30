import assert from "node:assert/strict";
import test from "node:test";
import { CASH } from "./cashText.ts";

test("cash English, Hindi, and Kannada copy has the same nonempty keys", () => {
  for (const [lang, copy] of Object.entries(CASH)) {
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(CASH.en).sort());
    for (const value of Object.values(copy)) {
      assert.ok(value.trim());
      if (lang === "hi") assert.match(value, /\p{Script=Devanagari}/u);
      if (lang === "kn") assert.match(value, /\p{Script=Kannada}/u);
    }
  }
});
