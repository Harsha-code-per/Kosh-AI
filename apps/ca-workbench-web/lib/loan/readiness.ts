export type ReadinessInput = {
  yearsInBusiness: number; annualTurnoverPaise: bigint; gstRegistered: boolean; udyamRegistered: boolean;
  gstOnTimeMonths: number; booksUpToDateMonths: number; bankStatementMonths: number; digitalReceiptPct: number;
  shortfallWeeks: number; overdueMsmeBills: number; itrFiledYears: number;
  repaymentHistory: "none" | "on_time" | "late";
};

export const readinessLimits = {
  yearsInBusiness: 50, gstOnTimeMonths: 12, booksUpToDateMonths: 12, bankStatementMonths: 12,
  digitalReceiptPct: 100, shortfallWeeks: 13, overdueMsmeBills: Number.MAX_SAFE_INTEGER, itrFiledYears: 3,
};

function whole(value: unknown, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : 0;
}

export function normalise(input?: unknown): ReadinessInput {
  const values = (input && typeof input === "object" ? input : {}) as Partial<ReadinessInput>;
  try {
    const { annualTurnoverPaise, repaymentHistory } = values;
    return {
      yearsInBusiness: whole(values.yearsInBusiness, readinessLimits.yearsInBusiness),
      annualTurnoverPaise: typeof annualTurnoverPaise === "bigint" && annualTurnoverPaise > 0n ? annualTurnoverPaise : 0n,
      gstRegistered: values.gstRegistered === true,
      udyamRegistered: values.udyamRegistered === true,
      gstOnTimeMonths: whole(values.gstOnTimeMonths, readinessLimits.gstOnTimeMonths),
      booksUpToDateMonths: whole(values.booksUpToDateMonths, readinessLimits.booksUpToDateMonths),
      bankStatementMonths: whole(values.bankStatementMonths, readinessLimits.bankStatementMonths),
      digitalReceiptPct: whole(values.digitalReceiptPct, readinessLimits.digitalReceiptPct),
      shortfallWeeks: whole(values.shortfallWeeks, readinessLimits.shortfallWeeks),
      overdueMsmeBills: whole(values.overdueMsmeBills, readinessLimits.overdueMsmeBills),
      itrFiledYears: whole(values.itrFiledYears, readinessLimits.itrFiledYears),
      repaymentHistory: repaymentHistory === "on_time" || repaymentHistory === "late" ? repaymentHistory : "none",
    };
  } catch {
    return normalise();
  }
}

type FactorId = "books" | "gst" | "bankVisibility" | "cashStability" | "incomeTax" | "hygiene" | "trackRecord" | "repayment";
export type Factor = { id: FactorId; points: number; max: number; status: "good" | "ok" | "weak" };
export type Fix = { factorId: FactorId; recoverablePoints: number; actionKey: `fix_${FactorId}` | "fix_gstRegistration" };

const proportion = (value: number, max: number, total: number) => Number(BigInt(value * max) / BigInt(total));

function factor(id: FactorId, points: number, max: number): Factor {
  return { id, points, max, status: points * 4 >= max * 3 ? "good" : points * 2 >= max ? "ok" : "weak" };
}

export function readiness(input: Partial<ReadinessInput>) {
  const data = normalise(input);
  const factors = [
    factor("books", proportion(data.booksUpToDateMonths, 20, 12), 20),
    factor("gst", data.gstRegistered ? proportion(data.gstOnTimeMonths, 15, 12) : 0, 15),
    factor("bankVisibility", proportion(data.bankStatementMonths, 8, 12) + proportion(data.digitalReceiptPct, 7, 100), 15),
    factor("cashStability", proportion(13 - data.shortfallWeeks, 15, 13), 15),
    factor("incomeTax", proportion(data.itrFiledYears, 10, 3), 10),
    factor("hygiene", Math.max(0, 6 - data.overdueMsmeBills) + 2 * Number(data.udyamRegistered) + 2 * Number(data.gstRegistered), 10),
    factor("trackRecord", Math.min(data.yearsInBusiness, 5) * 2, 10),
    factor("repayment", data.repaymentHistory === "on_time" ? 5 : data.repaymentHistory === "none" ? 2 : 0, 5),
  ];
  const score = factors.reduce((sum, row) => sum + row.points, 0);
  const band: "ready" | "almost" | "notYet" = score >= 75 ? "ready" : score >= 50 ? "almost" : "notYet";
  const fixes = factors.filter(row => row.points < row.max).map(({ id, max, points }): Fix => ({
    factorId: id, recoverablePoints: max - points,
    actionKey: id === "gst" && !data.gstRegistered ? "fix_gstRegistration" : `fix_${id}`,
  })).sort((a, b) => b.recoverablePoints - a.recoverablePoints || a.factorId.localeCompare(b.factorId, "en"));
  return { score, band, factors, fixes };
}
