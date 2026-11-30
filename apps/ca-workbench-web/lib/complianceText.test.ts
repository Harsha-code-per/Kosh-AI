import assert from "node:assert/strict";
import test from "node:test";
import { COMPLIANCE, fillCompliance } from "./complianceText.ts";

test("compliance translations preserve all keys and placeholder names", () => {
  const placeholders = (value: string) => [...value.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
  const keys = Object.keys(COMPLIANCE.en) as (keyof typeof COMPLIANCE.en)[];
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(COMPLIANCE[lang]).sort(), [...keys].sort());
    for (const key of keys) {
      assert.ok(COMPLIANCE[lang][key].trim(), `${lang}.${key} is blank`);
      assert.deepEqual(placeholders(COMPLIANCE[lang][key]), placeholders(COMPLIANCE.en[key]), `${lang}.${key}`);
    }
  }
  assert.equal(fillCompliance("{amount} on {date}", { amount: 0, date: "31 March" }), "0 on 31 March");
});
