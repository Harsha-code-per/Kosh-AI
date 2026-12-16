const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

export function parseRupeePaise(value: unknown): bigint | null {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [rupees, paise = ""] = value.split(".");
  return BigInt(rupees) * 100n + BigInt(paise.padEnd(2, "0"));
}

export function decimalPaise(paise: number | bigint): string {
  if (typeof paise === "number" && !Number.isSafeInteger(paise)) throw new RangeError("Money must be safe integer paise");
  const amount = BigInt(paise);
  const absolute = amount < 0n ? -amount : amount;
  return `${amount < 0n ? "-" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}

export function formatMoney(paise: number | bigint): string {
  // Intl accepts an exact decimal string at runtime; the TS lib still types only number | bigint.
  const exactFormat = rupees.format as unknown as (value: string) => string;
  return exactFormat(decimalPaise(paise));
}
