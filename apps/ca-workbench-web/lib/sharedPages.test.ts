import assert from "node:assert/strict";
import test from "node:test";
import { canOpen } from "./access.ts";
import { sharedView } from "./sharedPages.ts";
import { registrationDeadlines } from "./compliance/registrationDeadlines.ts";

for (const page of ["/compliance/calendar", "/compliance/notices", "/tally/approvals", "/audit"]) {
  for (const [role, view] of [["CA", "ca"], ["CLERK", "clerk"], ["OWNER", "owner"]] as const) {
    test(`${page} is reachable for ${role} with its session view`, () => {
      assert.equal(canOpen(role, page), true);
      assert.equal(sharedView(role), view);
    });
  }
}

test("shared views require a known session role", () => {
  assert.equal(sharedView("EMPLOYEE"), "owner");
  assert.equal(sharedView(undefined), null);
  assert.equal(sharedView("BRIDGE"), null);
});

test("the calendar derives deadlines only from the returned GST registrations", () => {
  const dates = registrationDeadlines("2026-10", [
    { gstin: "south", state_code: "29", filing_frequency: "QRMP" },
    { gstin: "north", state_code: "07", filing_frequency: "QRMP" },
    { gstin: "monthly", state_code: "29", filing_frequency: "MONTHLY" },
  ]);
  assert.deepEqual(dates.filter(row => row.form === "GSTR-3B").map(row => [row.date, row.registrations.map(item => item.id)]), [
    ["2026-10-20", ["monthly"]], ["2026-10-22", ["south"]], ["2026-10-24", ["north"]],
  ]);
  assert.deepEqual(registrationDeadlines("2026-10", []), []);
});
