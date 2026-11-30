import assert from "node:assert/strict";
import test from "node:test";
import { addDays, addMonths, financialYearEnd } from "./compliance/dates.ts";
import { DEMO_AS_OF, DEMO_FY_END, demoCalendarWindow, demoDeadlines, demoInvoices } from "./compliance/demoData.ts";
import { gstDeadlines, type TaxpayerProfile } from "./compliance/gstDeadlines.ts";
import { lateFee } from "./compliance/lateFee.ts";
import { msme43bh, type Purchase } from "./compliance/msme43bh.ts";
import { WRONG_ITC_INTEREST } from "./compliance/rules.ts";
import { readSessionInvoices } from "../app/compliance/msme/sessionInvoices.ts";

const monthly = { filing: "Monthly", hasGstr7: true, hasGstr8: true, hasGstr9: true, hasTds: true, hasAdvanceTax: true } as const;
const qrmp = { filing: "QRMP", stateGroup: "22nd", hasIff: true } as const;
const dates = (month: string, profile: TaxpayerProfile) =>
  Object.fromEntries(gstDeadlines(month, profile).map(row => [row.form, row.date]));

test("monthly schedules cover GST, TDS and all standard advance tax instalments", () => {
  assert.deepEqual(dates("2026-12", monthly), {
    TDS: "2026-12-07", "GSTR-7": "2026-12-10", "GSTR-8": "2026-12-10",
    "GSTR-1": "2026-12-11", "Advance tax": "2026-12-15", "GSTR-3B": "2026-12-20", "GSTR-9": "2026-12-31",
  });
  assert.equal(dates("2027-04", monthly).TDS, "2027-04-30");
  for (const month of ["2026-06", "2026-09", "2026-12", "2027-03"]) assert.equal(dates(month, monthly)["Advance tax"], `${month}-15`);
  assert.deepEqual(dates("2026-11", { filing: "Monthly" }), { "GSTR-1": "2026-11-11", "GSTR-3B": "2026-11-20" });
  assert.equal(gstDeadlines("2026-12", monthly).find(row => row.form === "GSTR-9")?.period, "FY 2025–2026");
});

test("QRMP first and second months, third month filings, and both state groups", () => {
  for (const month of ["2026-11", "2026-12"]) assert.deepEqual(dates(month, qrmp), { IFF: `${month}-13`, "PMT-06": `${month}-25` });
  assert.deepEqual(dates("2026-11", { ...qrmp, hasIff: false }), { "PMT-06": "2026-11-25" });
  assert.deepEqual(dates("2027-01", qrmp), { "GSTR-1": "2027-01-13", "GSTR-3B": "2027-01-22" });
  assert.equal(dates("2027-01", { ...qrmp, stateGroup: "24th" })["GSTR-3B"], "2027-01-24");
  assert.equal(gstDeadlines("2027-01", qrmp)[0].period, "2026-10 – 2026-12");
});

test("notification moves a deadline across months and preserves weekend and supplied holiday dates", () => {
  const options = {
    extensions: [{ form: "GSTR-3B", standardDate: "2026-11-20", date: "2026-12-05", reference: "Example CBIC notice" }] as const,
    holidays: { "2026-12-05": "Example holiday" },
  };
  assert.ok(gstDeadlines("2026-11", monthly, options).every(row => row.form !== "GSTR-3B"));
  const december = gstDeadlines("2026-12", monthly, options);
  assert.deepEqual(december[0], { form: "GSTR-3B", date: "2026-12-05", standardDate: "2026-11-20", period: "2026-10",
    reference: "Example CBIC notice", source: "extension", weekend: true, holiday: "Example holiday" });
  assert.equal(december.find(row => row.date === "2026-12-20")?.source, "standard");
  assert.equal(december.find(row => row.date === "2026-12-20")?.weekend, true);
  assert.throws(() => gstDeadlines("2026-13", monthly), RangeError);
  assert.throws(() => gstDeadlines("2026-12", monthly, { extensions: [{ form: "GSTR-1", standardDate: "2026-12-11", date: "2026-12-10" }] }), RangeError);
});

const calculation = {
  form: "GSTR-3B", nil: false, turnover: "upTo1_5Cr", dueDate: "2026-04-20",
  filedOn: "2026-05-20", netCashTaxPaise: 10_000_000n,
} as const;

test("GST fee and interest match hand-computed values and apply separate filing and payment clocks", () => {
  const regular = lateFee(calculation);
  assert.deepEqual([regular.feeDays, regular.feePaise, regular.interestDays, regular.interestPaise, regular.totalPaise],
    [30, 150_000n, 30, 147_945n, 297_945n]);
  const nil = lateFee({ ...calculation, nil: true, filedOn: "2026-04-30" });
  assert.deepEqual([nil.feeDays, nil.dailyFeePaise, nil.totalPaise], [10, 2_000n, 20_000n]);
  const one = lateFee({ ...calculation, form: "GSTR-1" });
  assert.deepEqual([one.feePaise, one.interestPaise], [150_000n, 0n]);
  const separate = lateFee({ ...calculation, filedOn: "2026-04-20", paidOn: "2026-05-20" });
  assert.deepEqual([separate.feePaise, separate.interestPaise], [0n, 147_945n]);
  for (const filedOn of ["2026-04-19", "2026-04-20"]) assert.equal(lateFee({ ...calculation, filedOn }).totalPaise, 0n);
  assert.deepEqual(WRONG_ITC_INTEREST, { annualPercent: 24, disputed: true });
  assert.throws(() => lateFee({ ...calculation, netCashTaxPaise: -1n }), RangeError);
  assert.throws(() => lateFee({ ...calculation, filedOn: "2026-04-31" }), RangeError);
});

test("100 days late reaches the first two caps, while the largest cap takes 200 days", () => {
  const options = { ...calculation, filedOn: addDays(calculation.dueDate, 100) };
  assert.equal(lateFee({ ...options, nil: true }).feePaise, 50_000n);
  assert.equal(lateFee(options).feePaise, 200_000n);
  assert.equal(lateFee({ ...options, turnover: "upTo5Cr" }).feePaise, 500_000n);
  assert.equal(lateFee({ ...options, turnover: "above5Cr", filedOn: addDays(calculation.dueDate, 201) }).feePaise, 1_000_000n);
});

const purchase: Purchase = { supplierType: "manufacturer", udyam: true, size: "micro", invoiceDate: "2027-03-01",
  agreement: { kind: "none" }, taxablePaise: 10_000_000 };
const assess = (changes: Partial<Purchase> = {}, asOf = "2027-04-10", extras = {}) =>
  msme43bh({ ...purchase, ...changes }, { asOf, financialYearEnd: "2027-03-31", ...extras });

test("MSME statuses cover both due-soon edges, paid dates and supplier eligibility", () => {
  assert.equal(assess({}, "2027-03-08").status, "upcoming");
  assert.equal(assess({}, "2027-03-09").status, "dueSoon");
  const due = assess({}, "2027-03-16");
  assert.deepEqual([due.dueDate, due.status, due.daysLeft, due.daysOverdue], ["2027-03-16", "dueSoon", 0, 0]);
  assert.equal(assess({}, "2027-03-17").daysOverdue, 1);
  assert.equal(assess().status, "overdue");
  assert.equal(assess({ paymentDate: "2027-03-16" }).status, "paidOnTime");
  assert.equal(assess({ paymentDate: "2027-03-17" }).status, "paidLate");
  for (const change of [{ size: "medium" }, { size: "large" }, { supplierType: "trader" }, { udyam: false }] as const) {
    const result = assess(change);
    assert.deepEqual([result.status, result.dueDate, result.amountAtRiskPaise], ["notApplicable", null, 0]);
  }
});

test("written terms use actual acceptance and cap positive credit days at 45", () => {
  assert.equal(assess({ acceptanceDate: "2027-03-02", agreement: { kind: "written", creditDays: 60 } }).dueDate, "2027-04-16");
  assert.equal(assess({ supplierType: "service", size: "small", agreement: { kind: "written", creditDays: 1 } }).dueDate, "2027-03-02");
  assert.throws(() => assess({ agreement: { kind: "written", creditDays: 0 } }), RangeError);
  assert.throws(() => assess({ acceptanceDate: "2027-02-28" }), RangeError);
  assert.throws(() => assess({ paymentDate: "2027-04-11" }), RangeError);
});

test("year-end comparisons include March 31, and taxable value and user rates drive the estimate", () => {
  assert.equal(assess({ paymentDate: "2027-03-31" }).disallowanceRisk, false);
  assert.equal(assess({ paymentDate: "2027-04-01" }).disallowanceRisk, true);
  assert.equal(assess({ invoiceDate: "2027-03-31" }, "2027-03-31").disallowanceRisk, true);
  assert.equal(assess({ invoiceDate: "2027-04-01" }).disallowanceRisk, false);
  assert.equal(assess({ invoiceDate: "2026-03-31" }).disallowanceRisk, false);
  assert.equal(assess({ invoiceDate: "2027-03-31", paymentDate: "2027-04-01" }).disallowanceRisk, false);
  assert.deepEqual([assess().amountAtRiskPaise, assess().estimatedTaxEffect], [10_000_000, 25_000]);
  assert.equal(assess({}, "2027-03-31", { taxRate: "12.5" }).estimatedTaxEffect, 12_500);
  assert.throws(() => assess({}, "2027-03-31", { taxRate: "101" }), RangeError);
  assert.throws(() => assess({}, "2027-03-31", { financialYearEnd: "2027-03-30" }), RangeError);
});

test("optional MSMED interest compounds at each monthly rest and prorates the final rest", () => {
  assert.equal(assess().indicativeInterestPaise, null);
  assert.equal(assess({ paymentDate: "2027-03-16" }, "2027-04-10", { bankRate: "6.5" }).indicativeInterestPaise, 0n);
  assert.equal(assess({}, "2027-04-16", { bankRate: "6.5" }).indicativeInterestPaise, 162_500n);
  assert.equal(assess({}, "2027-05-16", { bankRate: "6.5" }).indicativeInterestPaise, 327_641n);
  assert.equal(assess({}, "2027-03-17", { bankRate: "6.5" }).indicativeInterestPaise, 5_242n);
});

test("date math handles leap days and FY rollover, demo fixtures cover all statuses and 80 clients", () => {
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addDays("2028-02-28", 2), "2028-03-01");
  assert.equal(financialYearEnd("2027-03-31"), "2027-03-31");
  assert.equal(financialYearEnd("2027-04-01"), "2028-03-31");
  const results = demoInvoices.map(invoice => msme43bh(invoice, { asOf: DEMO_AS_OF, financialYearEnd: DEMO_FY_END }));
  assert.equal(demoInvoices.length, 12);
  assert.equal(new Set(results.map(result => result.status)).size, 6);
  const deadlines = demoDeadlines("2026-11");
  assert.equal(new Set(deadlines.flatMap(entry => entry.clients.map(client => client.id))).size, 80);
  assert.deepEqual(deadlines, demoDeadlines("2026-11"));
  assert.ok(demoCalendarWindow(DEMO_AS_OF).some(row => row.date.startsWith("2026-12")));
});

test("session invoices restore valid records and discard malformed or duplicate entries", () => {
  const invoice = { ...demoInvoices[0], id: "SESSION-1", supplier: "Test supplier", paymentDate: "2026-11-17" };
  assert.deepEqual(readSessionInvoices(JSON.stringify({
    asOf: "2026-11-15", invoices: [invoice, invoice, { ...invoice, id: "SESSION-2", taxablePaise: 1.25 }],
  })), { asOf: "2026-11-15", invoices: [invoice] });
  assert.equal(readSessionInvoices('{"asOf":"2026-02-30","invoices":[]}'), null);
});
