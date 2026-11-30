import test from "node:test";
import assert from "node:assert/strict";
import { AUDIT_TEXT } from "./auditText.ts";

test("audit English, Hindi and Kannada have the same nonempty keys", () => {
  for (const text of Object.values(AUDIT_TEXT)) {
    assert.deepEqual(Object.keys(text).sort(), Object.keys(AUDIT_TEXT.en).sort());
    for (const value of Object.values(text)) assert.ok(value.trim());
  }
});
