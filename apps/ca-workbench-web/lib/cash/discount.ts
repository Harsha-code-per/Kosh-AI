import { addDays, dateMs } from "../compliance/dates.ts";
import { paise } from "../tallyFlow.ts";

export const DAY_COUNT = 365;
export const SETTLEMENT_DAYS = 1;
export const defaultBid = { annualRate: "9", feeRate: "0.5", flatFee: "0", gstRate: "18" };
export type Bid = typeof defaultBid;

export const roundRatio = (numerator: bigint, denominator: bigint) =>
  (numerator + denominator / 2n) / denominator;

export function discount({
  facePaise, remainingDays, acceptDate, annualRate = defaultBid.annualRate, feeRate = defaultBid.feeRate,
  flatFee = defaultBid.flatFee, gstRate = defaultBid.gstRate,
}: Partial<Bid> & { facePaise: bigint; remainingDays: number; acceptDate: string }) {
  const rate = paise(annualRate), fee = paise(feeRate), gst = paise(gstRate), flat = paise(flatFee);
  if (facePaise < 0n || !Number.isSafeInteger(remainingDays) || remainingDays < 0 ||
      [rate, fee, gst].some(value => value > 10_000n)) throw new RangeError("Invalid invoice amount, term or percentage");
  const arrivalDate = addDays(acceptDate, SETTLEMENT_DAYS);
  dateMs(arrivalDate);
  const days = BigInt(remainingDays);
  const discountPaise = roundRatio(facePaise * rate * days, 10_000n * BigInt(DAY_COUNT));
  const feesPaise = roundRatio(facePaise * fee, 10_000n) + flat;
  const taxPaise = roundRatio(feesPaise * gst, 10_000n);
  const costPaise = discountPaise + feesPaise + taxPaise;
  const netPaise = facePaise - costPaise;
  const effectiveRate = days && netPaise > 0n
    ? roundRatio(costPaise * BigInt(DAY_COUNT) * 10_000n, netPaise * days) : null;
  return { discountPaise, feesPaise, taxPaise, costPaise, netPaise, effectiveRate, arrivalDate };
}
