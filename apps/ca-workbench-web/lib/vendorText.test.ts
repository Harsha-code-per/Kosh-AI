import test from "node:test";
import assert from "node:assert/strict";
import { VENDOR_TEXT } from "./vendorText.ts";

test("vendor English, Hindi and Kannada have the same nonempty keys", () => {
  for (const text of Object.values(VENDOR_TEXT)) {
    assert.deepEqual(Object.keys(text).sort(), Object.keys(VENDOR_TEXT.en).sort());
    for (const value of Object.values(text)) assert.ok(value.trim());
  }
});
