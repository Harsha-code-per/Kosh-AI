import assert from "node:assert/strict";
import { test } from "node:test";
import { readSaved, toProfile, writeSaved, type SchemeForm } from "./schemeProfile.ts";

test("an empty form gives an empty profile", () => {
  assert.deepEqual(toProfile({}), {});
});

test("turnover converts from rupees to exact paise", () => {
  for (const [annualTurnover, annualTurnoverPaise] of [
    ["0", 0n], ["125", 12500n], ["125.4", 12540n], ["125.04", 12504n], [".05", 5n],
    ["1,00,000", 10000000n], ["1,00,000.01", 10000001n], ["100,000.01", 10000001n],
    ["999999999999999.99", 99999999999999999n],
  ] as const) {
    assert.deepEqual(toProfile({ annualTurnover }), { annualTurnoverPaise }, annualTurnover);
  }
});

test("invalid and oversized turnover remains unknown", () => {
  for (const annualTurnover of ["-1", "NaN", "", " ", "Infinity", "1e8", "1.001", "1,,00", "1000000000000000", "9".repeat(1000)]) {
    assert.deepEqual(toProfile({ annualTurnover }), {}, annualTurnover);
  }
});

test("Not sure stays undefined while zero and no are preserved", () => {
  assert.deepEqual(toProfile({
    entity: "", sector: "Not sure", state: "Not sure", annualTurnover: "", employees: "Not sure", yearsInBusiness: "",
    udyamRegistered: "Not sure", gstScheme: "", ownerWoman: "Not sure", ownerScSt: "", ownerAge: "Not sure", needsLoan: "",
  }), {});
  assert.deepEqual(toProfile({ employees: "0", yearsInBusiness: "1.5", udyamRegistered: "no", ownerWoman: "yes" }), {
    employees: 0, yearsInBusiness: 1.5, udyamRegistered: false, ownerWoman: true,
  });
  assert.deepEqual(toProfile({ employees: "1.5", yearsInBusiness: "-1", ownerAge: "Infinity" }), {});
});

test("state names map to GST state codes", () => {
  assert.equal(toProfile({ state: "Karnataka" }).stateCode, "29");
  assert.equal(toProfile({ state: "Delhi" }).stateCode, "07");
  assert.equal(toProfile({ state: "Maharashtra" }).stateCode, "27");
  assert.equal(toProfile({ state: "Invalid" }).stateCode, undefined);
});

test("readSaved survives absent, corrupt and throwing storage", () => {
  assert.deepEqual(readSaved({ getItem: () => null }), {});
  assert.deepEqual(readSaved({ getItem: () => "{" }), {});
  assert.deepEqual(readSaved({ getItem: () => "null" }), {});
  assert.deepEqual(readSaved({ getItem: () => { throw new Error("blocked"); } }), {});
});

test("writeSaved survives throwing storage", () => {
  assert.doesNotThrow(() => writeSaved({ entity: "llp" }, { setItem: () => { throw new Error("blocked"); } }));
});

test("a saved form round trips and storage only keeps valid profile fields", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
  const form: SchemeForm = {
    entity: "llp", sector: "services", state: "Karnataka", annualTurnover: "1,00,000.05", employees: "12",
    yearsInBusiness: "3.5", specifiedProfession: "yes", udyamRegistered: "yes", gstScheme: "regular", ownerWoman: "yes", ownerScSt: "no",
    ownerAge: "33", needsLoan: "no",
  };
  const extraFields = { name: "Example Name", pan: "ABCDE1234F", gstin: "29ABCDE1234F1Z5" };
  writeSaved({ ...form, ...extraFields }, storage);
  assert.deepEqual(JSON.parse([...data.values()][0]), form);
  assert.deepEqual(readSaved(storage), form);
  assert.deepEqual(toProfile(readSaved(storage)), {
    entity: "llp", sector: "services", stateCode: "29", annualTurnoverPaise: 10000005n, employees: 12,
    yearsInBusiness: 3.5, specifiedProfession: true, udyamRegistered: true, gstScheme: "regular", ownerWoman: true, ownerScSt: false,
    ownerAge: 33, needsLoan: false,
  });
  const sanitized = { ...form };
  delete sanitized.employees;
  delete sanitized.ownerAge;
  assert.deepEqual(readSaved({
    getItem: () => JSON.stringify({ ...form, ...extraFields, employees: -1, ownerAge: extraFields.pan }),
  }), sanitized);
});
