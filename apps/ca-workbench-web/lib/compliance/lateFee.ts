import { dayDifference } from "./dates.ts";
import { COMPLIANCE_RULES } from "./rules.ts";

export type TurnoverSlab = Exclude<keyof typeof COMPLIANCE_RULES.lateFee.capsPaise, "nil">;

export function lateFee({
  form, nil, turnover, dueDate, filedOn, paidOn = filedOn, netCashTaxPaise,
}: {
  form: "GSTR-3B" | "GSTR-1"; nil: boolean; turnover: TurnoverSlab;
  dueDate: string; filedOn: string; paidOn?: string; netCashTaxPaise: bigint;
}) {
  if (netCashTaxPaise < 0n) throw new RangeError("Net cash tax must be non-negative");
  const rules = COMPLIANCE_RULES.lateFee;
  const feeDays = Math.max(0, dayDifference(filedOn, dueDate));
  const interestDays = form === "GSTR-3B" && !nil ? Math.max(0, dayDifference(paidOn, dueDate)) : 0;
  const dailyFeePaise = rules.perDayPaise[nil ? "nil" : "regular"];
  const capPaise = rules.capsPaise[nil ? "nil" : turnover];
  const uncapped = BigInt(feeDays) * dailyFeePaise;
  const feePaise = uncapped < capPaise ? uncapped : capPaise;
  const denominator = BigInt(100 * rules.yearDays);
  const numerator = netCashTaxPaise * BigInt(rules.cashInterestPercent) * BigInt(interestDays);
  const interestPaise = (numerator + denominator / 2n) / denominator;
  return { feeDays, interestDays, dailyFeePaise, capPaise, feePaise, interestPaise, totalPaise: feePaise + interestPaise };
}
