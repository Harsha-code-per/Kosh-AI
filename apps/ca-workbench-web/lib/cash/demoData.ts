import { addDays, addMonths } from "../compliance/dates.ts";
import { DEMO_AS_OF } from "../compliance/demoData.ts";
import { gstDeadlines } from "../compliance/gstDeadlines.ts";
import { FORECAST_WEEKS, type ForecastInput } from "./forecast.ts";

export const demoBusiness = "Lakshmi Textiles";
export const demoBufferPaise = 5_000_000n;
const start = DEMO_AS_OF;
const at = (day: number) => addDays(start, day);

const receivables = [
  ["Arjun Retail", 100_000, 6], ["Lotus Home", 80_000, 12], ["Sona Uniforms", 120_000, 19],
  ["Malabar Stores", 280_000, 40], ["Coastal Living", 190_000, 46], ["Nandi Retail", 220_000, 54],
  ["Kaveri Trading", 110_000, 58], ["Deccan Furnishings", 240_000, 63], ["Indigo Stores", 175_000, 69],
  ["Marigold Home", 110_000, 77], ["Vijaya Retail", 130_000, 82], ["Lotus Home", 95_000, 90],
] as const;

const payables = [
  ["Kaveri Dyes", 55_000, 4, true], ["Navkar Traders", 65_000, 8, false],
  ["Lotus Label Studio", 70_000, 14, true], ["Deccan Packaging", 60_000, 22, false],
  ["Shree Ganesh Yarn", 265_000, 29, true], ["Nandi Loom Service", 30_000, 37, true],
  ["Balaji Transport", 95_000, 48, false], ["Kaveri Dyes", 110_000, 59, true],
  ["Navkar Traders", 185_000, 72, false], ["Lotus Label Studio", 90_000, 82, true],
] as const;

const end = at(FORECAST_WEEKS * 7 - 1);
const taxes: ForecastInput["fixed"][number][] = [];
for (let month = start.slice(0, 7); month <= end.slice(0, 7); month = addMonths(month + "-01", 1).slice(0, 7)) {
  for (const { date, form } of gstDeadlines(month, { filing: "Monthly", hasTds: true })) {
    if (date < start || date > end || (form !== "GSTR-3B" && form !== "TDS")) continue;
    taxes.push({ id: form + date, label: form, date, amountPaise: form === "TDS" ? 3_500_000n : 2_500_000n });
  }
}

export const demoForecast: ForecastInput = {
  start, openingPaise: 45_000_000n, delayDays: 0,
  receivables: receivables.map(([label, rupees, day], i) => ({
    id: "R-" + (i + 1), label, date: at(day), amountPaise: BigInt(rupees) * 100n,
  })),
  payables: payables.map(([label, rupees, day, msme], i) => ({
    id: "P-" + (i + 1), label, date: at(day), amountPaise: BigInt(rupees) * 100n,
    purchase: msme ? { supplierType: "manufacturer", size: "micro", udyam: true, invoiceDate: at(day - 30),
      agreement: { kind: "written", creditDays: 30 } } : undefined,
  })),
  fixed: [11, 41, 72].flatMap((day, i) => [
    { id: "wages-" + i, label: "wages", date: at(day), amountPaise: 15_000_000n },
    { id: "rent-" + i, label: "rent", date: at(day + 2), amountPaise: 5_500_000n },
  ]).concat(taxes).sort((a, b) => a.date.localeCompare(b.date)),
};
