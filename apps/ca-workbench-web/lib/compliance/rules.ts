// Standard schedules only. Supply notification overrides and applicable holidays to the calendar.
export const COMPLIANCE_RULES = {
  gst: {
    gstr1Monthly: 11, gstr1Quarterly: 13, iff: 13,
    gstr3bMonthly: 20, gstr3bQuarterly: { "22nd": 22, "24th": 24 },
    pmt06: 25, gstr7: 10, gstr8: 10, gstr9: { month: 12, day: 31 },
    quarterMonths: 3,
  },
  incomeTax: {
    tds: 7, tdsMarch: 30,
    advanceTax: { 3: 15, 6: 15, 9: 15, 12: 15 } as Partial<Record<number, number>>,
  },
  financialYear: { month: 3, day: 31 },
  // Combined CGST + SGST. Slabs use prior-year aggregate annual turnover (AATO).
  lateFee: {
    perDayPaise: { nil: 2_000n, regular: 5_000n },
    capsPaise: { nil: 50_000n, upTo1_5Cr: 200_000n, upTo5Cr: 500_000n, above5Cr: 1_000_000n },
    cashInterestPercent: 18, yearDays: 365,
  },
  msme: {
    noAgreementDays: 15, maxAgreementDays: 45, dueSoonDays: 7,
    defaultTaxRate: "25", defaultBankRate: "6.5", bankRateMultiplier: 3, restsPerYear: 12,
  },
} as const;

// Optional reference only. Disputed across sources, verify before applying.
export const WRONG_ITC_INTEREST = { annualPercent: 24, disputed: true } as const;
