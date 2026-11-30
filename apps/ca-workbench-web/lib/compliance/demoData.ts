import { clients } from "../mock.ts";
import { addDays, addMonths, dayDifference, financialYearEnd } from "./dates.ts";
import { gstDeadlines, type Deadline, type TaxpayerProfile } from "./gstDeadlines.ts";
import type { Purchase } from "./msme43bh.ts";

export const DEMO_AS_OF = "2026-11-18";
export const DEMO_FY_END = financialYearEnd(DEMO_AS_OF);

type DemoClient = Pick<(typeof clients)[number], "id" | "businessName" | "filing">;
export type AgendaEntry = Deadline & { clients: DemoClient[] };

const profiles = clients.map((client, i) => {
  const common = { hasGstr7: i % 13 === 0, hasGstr8: i % 17 === 0, hasGstr9: i % 3 === 0, hasTds: i % 2 === 0, hasAdvanceTax: i % 3 !== 0 };
  const profile: TaxpayerProfile = client.filing === "Monthly" ? { ...common, filing: "Monthly" } : {
    ...common, filing: "QRMP", stateGroup: "22nd", hasIff: i % 8 === 0,
  };
  const { id, businessName, filing } = client;
  return { profile, client: { id, businessName, filing } };
});

export function demoDeadlines(month: string): AgendaEntry[] {
  const entries = new Map<string, AgendaEntry>();
  for (const { profile, client } of profiles) {
    for (const row of gstDeadlines(month, profile)) {
      const key = `${row.date}/${row.form}/${row.period}`;
      const entry = entries.get(key);
      if (entry) entry.clients.push(client);
      else entries.set(key, { ...row, clients: [client] });
    }
  }
  return [...entries.values()].sort((a, b) => a.date.localeCompare(b.date) || a.form.localeCompare(b.form));
}

export function demoCalendarWindow(asOf: string) {
  const from = asOf.slice(0, 7);
  const through = addDays(asOf, 29);
  const entries: AgendaEntry[] = [];
  for (let month = from; month <= through.slice(0, 7); month = addMonths(`${month}-01`, 1).slice(0, 7)) {
    entries.push(...demoDeadlines(month));
  }
  return entries.filter(entry => dayDifference(entry.date, asOf) >= 0 && entry.date <= through);
}

export type SupplierInvoice = Purchase & { id: string; supplier: string };

const suppliers: (Pick<SupplierInvoice, "supplier" | "supplierType" | "size" | "udyam"> & {
  age: number; amount: number; creditDays?: number; paidAge?: number; acceptedAfter?: number;
})[] = [
  { supplier: "Kaveri Tool Works", supplierType: "manufacturer", size: "micro", udyam: true, age: 40, amount: 136500, creditDays: 30 },
  { supplier: "Nandi Calibration Labs", supplierType: "service", size: "small", udyam: true, age: 12, amount: 48000 },
  { supplier: "Malabar Cartons", supplierType: "manufacturer", size: "small", udyam: true, age: 13, amount: 71850, creditDays: 45, acceptedAfter: 2 },
  { supplier: "Annapurna Fasteners", supplierType: "manufacturer", size: "small", udyam: true, age: 50, amount: 89300, creditDays: 45, paidAge: 5 },
  { supplier: "Patel Aluminium", supplierType: "manufacturer", size: "micro", udyam: true, age: 45, amount: 124900, paidAge: 17 },
  { supplier: "Navkar Industrial Traders", supplierType: "trader", size: "small", udyam: true, age: 30, amount: 58200 },
  { supplier: "Balaji Drive Systems", supplierType: "manufacturer", size: "medium", udyam: true, age: 33, amount: 215000 },
  { supplier: "Mehta Foundry", supplierType: "manufacturer", size: "micro", udyam: false, age: 24, amount: 127600 },
  { supplier: "Lotus Label Studio", supplierType: "service", size: "micro", udyam: true, age: 15, amount: 27500 },
  { supplier: "Deccan Seal Engineering", supplierType: "manufacturer", size: "small", udyam: true, age: 17, amount: 67125, acceptedAfter: 3 },
  { supplier: "Vijaya Electrical Services", supplierType: "service", size: "micro", udyam: true, age: 32, amount: 34300, creditDays: 20 },
  { supplier: "Shree Ganesh Textiles", supplierType: "manufacturer", size: "small", udyam: true, age: 26, amount: 196750, creditDays: 35 },
];

export const demoInvoices: SupplierInvoice[] = suppliers.map((row, i) => ({
  id: `DEMO-${String(i + 1).padStart(3, "0")}`, supplier: row.supplier, supplierType: row.supplierType, size: row.size, udyam: row.udyam,
  invoiceDate: addDays(DEMO_AS_OF, -row.age),
  acceptanceDate: row.acceptedAfter === undefined ? undefined : addDays(DEMO_AS_OF, row.acceptedAfter - row.age),
  paymentDate: row.paidAge === undefined ? undefined : addDays(DEMO_AS_OF, -row.paidAge),
  agreement: row.creditDays === undefined ? { kind: "none" } : { kind: "written", creditDays: row.creditDays },
  taxablePaise: row.amount * 100,
}));
