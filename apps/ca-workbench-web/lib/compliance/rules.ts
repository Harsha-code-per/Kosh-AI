// Unsourced baseline: no rule-specific source link or effective range is documented.
const unsourced = { effective_from: null, effective_to: null, source: null } as const;

// Standard schedules only. Supply notification overrides and applicable holidays to the calendar.
export const COMPLIANCE_RULES = {
  gst: {
    ...unsourced,
    gstr1Monthly: 11, gstr1Quarterly: 13, iff: 13,
    gstr3bMonthly: 20, gstr3bQuarterly: { "22nd": 22, "24th": 24 },
    pmt06: 25, gstr7: 10, gstr8: 10, gstr9: { month: 12, day: 31 },
    quarterMonths: 3,
  },
  incomeTax: {
    ...unsourced,
    tds: 7, tdsMarch: 30,
    advanceTax: { 3: 15, 6: 15, 9: 15, 12: 15 } as Partial<Record<number, number>>,
  },
  financialYear: { ...unsourced, month: 3, day: 31 },
  // Combined CGST + SGST. Slabs use prior-year aggregate annual turnover (AATO).
  lateFee: {
    ...unsourced,
    perDayPaise: { nil: 2_000n, regular: 5_000n },
    capsPaise: { nil: 50_000n, upTo1_5Cr: 200_000n, upTo5Cr: 500_000n, above5Cr: 1_000_000n },
    cashInterestPercent: 18, yearDays: 365,
  },
  msme: {
    ...unsourced,
    noAgreementDays: 15, maxAgreementDays: 45, dueSoonDays: 7,
    defaultTaxRate: "25", defaultBankRate: "6.5", bankRateMultiplier: 3, restsPerYear: 12,
  },
} as const;

// Unsourced, disputed reference only. Verify before applying.
export const WRONG_ITC_INTEREST = { annualPercent: 24, disputed: true } as const;

type GstRuleValues = {
  rates: { schedule: "previous" | "check-current" };
  einvoice: { minimumTurnoverCrore: number; maximumAgeDays: number };
  returns: { maximumYearsAfterDue: number | null };
};
export type GstRuleId = keyof GstRuleValues;
type Version<T> = {
  effective_from: string | null;
  effective_to: string | null;
  source: string;
  value: T;
};

const rateSource = "https://gstcouncil.gov.in/sites/default/files/2025-04/09-2025-ct-eng.pdf";
const invoiceSource = "https://www.mahagst.gov.in/public/uploads/gstnadvisory/1760531580_293%20Advisory%20Time%20Limit%20for%20Reporting%20e%20Invoice%20on%20the%20IRP%20Portal%20%20Lowering%20of%20Threshold%20to%20AATO%2010%20Crores%20and%20Above.pdf";
const returnSource = "https://www.mahagst.gov.in/public/uploads/gstnadvisory/1760596541_353%20Barring%20of%20GST%20Return%20on%20expiry%20of%20three%20years.pdf";

// Start is inclusive and end is exclusive. An open start describes the baseline
// before the cited change, without asserting when that baseline began.
export const GST_RULE_VERSIONS: { [K in GstRuleId]: readonly Version<GstRuleValues[K]>[] } = {
  rates: [
    { effective_from: null, effective_to: "2025-09-22", source: rateSource, value: { schedule: "previous" } },
    { effective_from: "2025-09-22", effective_to: null, source: rateSource, value: { schedule: "check-current" } },
  ],
  einvoice: [
    { effective_from: null, effective_to: "2025-04-01", source: invoiceSource, value: { minimumTurnoverCrore: 100, maximumAgeDays: 30 } },
    { effective_from: "2025-04-01", effective_to: null, source: invoiceSource, value: { minimumTurnoverCrore: 10, maximumAgeDays: 30 } },
  ],
  returns: [
    { effective_from: null, effective_to: "2023-10-01", source: returnSource, value: { maximumYearsAfterDue: null } },
    { effective_from: "2023-10-01", effective_to: null, source: returnSource, value: { maximumYearsAfterDue: 3 } },
  ],
};

export const GST_RULE_IDS = Object.keys(GST_RULE_VERSIONS) as GstRuleId[];
export const gstToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** Pass the bill or return date as YYYY-MM-DD. With no date, use today in India. */
export function gstRuleAt<K extends GstRuleId>(id: K, date = gstToday()): Version<GstRuleValues[K]> | undefined {
  return GST_RULE_VERSIONS[id].find(version => (!version.effective_from || date >= version.effective_from)
    && (!version.effective_to || date < version.effective_to));
}
