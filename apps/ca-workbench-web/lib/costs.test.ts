import test from "node:test";
import assert from "node:assert/strict";
import { breakEven, clientCost, economics, RATE } from "./costs.ts";
import { GSP_ADDON, PLANS } from "./pricing.ts";

test("one client costs about ₹13 a month to run, even used heavily", () => {
  const c = clientCost();
  assert.ok(c.total > 10 && c.total < 15, String(c.total));
  assert.ok(c.whatsapp > 4 && c.ai > 4 && c.storage > 3);
});

test("every paid plan keeps at least 35% after running costs at full load (heavy usage), and each extra client pays more than it costs", () => {
  for (const n of [6, 30, 31, 100, 101, 500]) assert.ok(economics(n).margin >= 0.35, `${n} clients: ${economics(n).margin}`);
  const firm = PLANS.find(p => p.id === "firm")!;
  assert.ok(firm.extra > clientCost().total * (1 + RATE.paymentFee));
});

test("fetching 2B through a GSP costs more than a client pays, so it is not in the plans", () => {
  assert.ok(RATE.gspPerGstin > economics(30).price / 30);
  assert.ok(GSP_ADDON > RATE.gspPerGstin * (1 + RATE.paymentFee));      // the add-on pays for itself
});

test("a free CA costs us a little; break-even is a few hundred paying CAs", () => {
  assert.equal(economics(5).price, 0);
  assert.ok(economics(5).cost < 100);
  assert.ok(breakEven(20) > 200 && breakEven(20) < 600, String(breakEven(20)));
});
