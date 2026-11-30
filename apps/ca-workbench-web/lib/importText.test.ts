import assert from "node:assert/strict";
import test from "node:test";
import { IMPORT_TEXT } from "./importText.ts";

test("import English, Hindi and Kannada have the same nonempty keys", () => {
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(IMPORT_TEXT[lang]).sort(), Object.keys(IMPORT_TEXT.en).sort());
    for (const value of Object.values(IMPORT_TEXT[lang])) assert.ok(value.trim());
  }
});
