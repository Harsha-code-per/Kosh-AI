import test from "node:test";
import assert from "node:assert/strict";
import { clients } from "./mock.ts";
import { creditAtRisk, lakh, nextStep, STAGES, stageOf, todos } from "./month.ts";

test("every client is in exactly one stage, and the demo month has work in each", () => {
  const counts = STAGES.map(s => clients.filter(c => stageOf(c) === s).length);
  assert.equal(counts.reduce((a, b) => a + b, 0), clients.length);
  assert.ok(counts.every(n => n > 0), String(counts));
});

test("stages follow the order of the month: bills before matching, filed last", () => {
  const c = clients.find(x => x.billsPending && !x.readyToFile)!;
  assert.equal(stageOf(c), "bills");
  assert.equal(stageOf({ ...c, billsPending: 0 }), "match");
  assert.equal(stageOf({ ...c, billsPending: 0, readyToFile: true }), "ready");
  assert.equal(stageOf({ ...c, billsPending: 0, readyToFile: true, otpRequested: true }), "client");
  assert.equal(stageOf({ ...c, filed: true }), "filed");
});

test("credit at risk is the tax on bills missing from or differing with 2B, like the engine's deferred_itc", () => {
  const c = clients.find(x => x.invoices.some(i => i.status === "FUZZY") && x.pendingVendor2b)!;
  const expected = c.invoices.filter(i => i.status === "MISSING_2B" || i.status === "MISMATCH").reduce((n, i) => n + i.register.taxPaise, 0);
  assert.equal(creditAtRisk(c), expected);
  assert.ok(expected > 0);
});

test("every client who has work names a next step and a button; filed clients have none", () => {
  for (const c of clients) {
    const step = nextStep(c);
    assert.ok(step.text.length > 5 && !step.text.includes("undefined"));
    assert.equal(step.action === null, stageOf(c) === "filed");
  }
});

test("do-today lines cover each client with a button exactly once", () => {
  const ids = todos(clients).flatMap(t => t.ids);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, clients.filter(c => stageOf(c) !== "filed").length);
  assert.equal(lakh(20_25_055_98), "₹20.25 lakh");
  assert.match(todos(clients)[0].text, /^clients haven't sent all October bills$/);
});
