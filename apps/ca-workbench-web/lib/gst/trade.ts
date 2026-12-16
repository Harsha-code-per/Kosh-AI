function scaled(value: string, digits: 2 | 3): bigint {
  const [whole, fraction = ""] = value.trim().split(".");
  if (!/^\d+(?:\.\d+)?$/.test(value.trim()) || fraction.length > digits) {
    throw new RangeError("Invalid decimal");
  }
  return BigInt(whole + fraction.padEnd(digits, "0"));
}

export function parseRupees(value: string): bigint {
  return scaled(value, 2);
}

export function parseRate(value: string): bigint {
  return scaled(value, 3);
}

// Round each duty to the nearest paise, half up, before using it in the next base.
function percentage(base: bigint, rate: string): bigint {
  return (base * parseRate(rate) + 50_000n) / 100_000n;
}

export function calculateImport(input: {
  assessableValue: bigint;
  bcdRate: string;
  swsRate?: string;
  otherDuty?: bigint;
  igstRate: string;
  creditNotAllowed?: boolean;
}) {
  const { assessableValue, bcdRate, swsRate = "10", otherDuty = 0n, igstRate } = input;
  if (assessableValue < 0n || otherDuty < 0n) throw new RangeError("Negative amount");
  const bcd = percentage(assessableValue, bcdRate);
  const sws = percentage(bcd, swsRate);
  const duties = bcd + sws + otherDuty;
  const igst = percentage(assessableValue + duties, igstRate);
  const customsTotal = duties + igst;
  const credit = input.creditNotAllowed ? 0n : igst;
  return { bcd, sws, igst, customsTotal, credit, landedCost: assessableValue + customsTotal - credit };
}

// The claim is also limited to the electronic credit ledger balance (CGST Rule 89(3), Circular 125/44/2019).
export function lutRefund(zeroRated: bigint, adjusted: bigint, netItc: bigint, ledgerBalance?: bigint): bigint {
  if (zeroRated < 0n || adjusted <= 0n || netItc < 0n || zeroRated > adjusted || (ledgerBalance ?? 0n) < 0n) {
    throw new RangeError("Invalid turnover or credit");
  }
  const refund = (zeroRated * netItc + adjusted / 2n) / adjusted;
  const limit = ledgerBalance !== undefined && ledgerBalance < netItc ? ledgerBalance : netItc;
  return refund > limit ? limit : refund;
}

export function paidIgstRefund(exportValue: bigint, rate: string, notified: boolean): bigint {
  if (notified || exportValue < 0n) throw new RangeError("Ineligible export");
  return percentage(exportValue, rate);
}
