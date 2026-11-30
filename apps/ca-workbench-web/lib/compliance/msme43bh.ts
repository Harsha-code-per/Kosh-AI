import { paise } from "../tallyFlow.ts";
import { addDays, addMonths, dayDifference, financialYearEnd } from "./dates.ts";
import { COMPLIANCE_RULES } from "./rules.ts";

export type Purchase = {
  supplierType: "manufacturer" | "service" | "trader";
  udyam: boolean;
  size: "micro" | "small" | "medium" | "large";
  invoiceDate: string;
  acceptanceDate?: string;
  agreement: { kind: "none" } | { kind: "written"; creditDays: number };
  paymentDate?: string;
  taxablePaise: number;
};
export type MsmeStatus = "notApplicable" | "upcoming" | "dueSoon" | "overdue" | "paidOnTime" | "paidLate";

function rateBasisPoints(rate: string) {
  const points = paise(rate);
  if (points > 10_000n) throw new RangeError("Rate must be between 0 and 100 percent");
  return points;
}

export function msme43bh(purchase: Purchase, {
  asOf, financialYearEnd: cutoff, taxRate = COMPLIANCE_RULES.msme.defaultTaxRate, bankRate,
}: { asOf: string; financialYearEnd: string; taxRate?: string; bankRate?: string }) {
  const rules = COMPLIANCE_RULES.msme;
  const { supplierType, udyam, size, invoiceDate, acceptanceDate = invoiceDate, agreement, paymentDate, taxablePaise } = purchase;
  const taxBasisPoints = rateBasisPoints(taxRate);
  if (financialYearEnd(cutoff) !== cutoff || dayDifference(acceptanceDate, invoiceDate) < 0 ||
      (paymentDate && (dayDifference(paymentDate, acceptanceDate) < 0 || dayDifference(paymentDate, asOf) > 0)) ||
      !Number.isSafeInteger(taxablePaise) || taxablePaise < 0) throw new RangeError("Invalid purchase dates or taxable value");
  dayDifference(asOf, cutoff);
  if (agreement.kind === "written" && (!Number.isSafeInteger(agreement.creditDays) || agreement.creditDays < 1)) {
    throw new RangeError("Written credit term must be a positive whole number of days");
  }
  const applicable = udyam && supplierType !== "trader" && (size === "micro" || size === "small");
  const creditDays = agreement.kind === "none" ? rules.noAgreementDays : Math.min(agreement.creditDays, rules.maxAgreementDays);
  const dueDate = applicable ? addDays(acceptanceDate, creditDays) : null;
  const elapsed = dueDate ? dayDifference(paymentDate ?? asOf, dueDate) : 0;
  const status: MsmeStatus = !applicable ? "notApplicable" : paymentDate ? (elapsed > 0 ? "paidLate" : "paidOnTime") :
    elapsed > 0 ? "overdue" : elapsed >= -rules.dueSoonDays ? "dueSoon" : "upcoming";
  // Unpaid invoices are assessed at the chosen cutoff, or projected there while the FY is open.
  const disallowanceRisk = applicable && financialYearEnd(invoiceDate) === cutoff && acceptanceDate <= asOf &&
    (!paymentDate || (paymentDate > cutoff && elapsed > 0));
  const amountAtRiskPaise = disallowanceRisk ? taxablePaise : 0;
  const taxEffectPaise = Number((BigInt(amountAtRiskPaise) * taxBasisPoints + 5_000n) / 10_000n);
  return {
    acceptanceDate, creditDays, dueDate, status, daysOverdue: Math.max(0, elapsed),
    daysLeft: !paymentDate && applicable ? Math.max(0, -elapsed) : 0,
    disallowanceRisk, amountAtRiskPaise, taxEffectPaise, estimatedTaxEffect: taxEffectPaise / 100,
    indicativeInterestPaise: bankRate === undefined ? null :
      msmedInterest(BigInt(taxablePaise), dueDate, paymentDate ?? asOf, rateBasisPoints(bankRate)),
  };
}

function msmedInterest(principal: bigint, dueDate: string | null, endDate: string, bankBasisPoints: bigint): bigint {
  if (!dueDate || endDate <= dueDate || bankBasisPoints === 0n || principal === 0n) return 0n;
  const { bankRateMultiplier, restsPerYear } = COMPLIANCE_RULES.msme;
  const [startYear, startMonth] = dueDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  let months = (endYear - startYear) * restsPerYear + endMonth - startMonth;
  if (addMonths(dueDate, months) > endDate) months--;
  const lastRest = addMonths(dueDate, months);
  const restDays = BigInt(dayDifference(addMonths(dueDate, months + 1), lastRest));
  const remaining = BigInt(dayDifference(endDate, lastRest));
  const monthlyBase = BigInt(restsPerYear * 10_000);
  const annualRate = bankBasisPoints * BigInt(bankRateMultiplier);
  // Compound at calendar-month anniversaries, prorating the last partial rest.
  const denominator = monthlyBase ** BigInt(months + 1) * restDays;
  const balance = principal * (monthlyBase + annualRate) ** BigInt(months) * (monthlyBase * restDays + annualRate * remaining);
  return (balance - principal * denominator + denominator / 2n) / denominator;
}
