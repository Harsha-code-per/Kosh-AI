import type { ReadinessInput } from "./readiness.ts";

export const demoReadiness: ReadinessInput = {
  yearsInBusiness: 3, annualTurnoverPaise: 360_000_000n, gstRegistered: true, udyamRegistered: false,
  gstOnTimeMonths: 8, booksUpToDateMonths: 9, bankStatementMonths: 6, digitalReceiptPct: 65,
  shortfallWeeks: 3, overdueMsmeBills: 2, itrFiledYears: 2, repaymentHistory: "none",
};
