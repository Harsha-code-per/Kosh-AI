import type { Client, Invoice, InvoiceStatus } from "./mock.ts";
import { VENDOR_TEXT } from "./vendorText.ts";
import type { Lang } from "./ownerText.ts";
import type { SupplierAnswer } from "./supplierReply.ts";

export const vendorTiers = ["Reliable", "Watch", "High risk"] as const;
export type VendorTier = typeof vendorTiers[number];
export type Vendor = {
  gstin: string;
  name: string;
  invoiceCount: number;
  taxablePaise: number;
  taxPaise: number;
  atRiskPaise: number;
  counts: Record<InvoiceStatus, number>;
  score: number;
  tier: VendorTier;
  affectedClients: { id: string; name: string; invoices: Invoice[] }[];
};

const isAtRisk = (status: InvoiceStatus) => status === "MISSING_2B" || status === "MISMATCH";

export function vendorReplyText(reply: SupplierAnswer, lang: Lang): string {
  const t = VENDOR_TEXT[lang];
  switch (reply.answer) {
    case "FILED": return t.supplierFiled;
    case "WILL_FILE": return t.supplierWillFile.replace("{date}", reply.by ?? "");
    case "NOT_OURS": return t.supplierDisputed;
  }
}

export function aggregateVendors(clients: readonly Pick<Client, "id" | "businessName" | "invoices">[]): Vendor[] {
  const vendors = new Map<string, { vendor: Vendor; exactValue: number; missingValue: number }>();
  for (const client of clients) {
    const affected = new Map<string, Vendor["affectedClients"][number]>();
    for (const invoice of client.invoices) {
      const { vendorGstin, status, register } = invoice;
      let group = vendors.get(vendorGstin);
      if (!group) {
        group = { exactValue: 0, missingValue: 0, vendor: {
          gstin: vendorGstin, name: invoice.vendor, invoiceCount: 0, taxablePaise: 0, taxPaise: 0,
          atRiskPaise: 0, counts: { EXACT: 0, FUZZY: 0, MISMATCH: 0, MISSING_2B: 0 },
          score: 0, tier: "High risk", affectedClients: [],
        } };
        vendors.set(vendorGstin, group);
      }
      const { vendor } = group;
      vendor.invoiceCount++;
      vendor.counts[status]++;
      vendor.taxablePaise += register.taxablePaise;
      vendor.taxPaise += register.taxPaise;
      if (status === "EXACT") group.exactValue += register.taxablePaise;
      if (status === "MISSING_2B") group.missingValue += register.taxablePaise;
      if (invoice.itcIneligible || !isAtRisk(status)) continue;
      vendor.atRiskPaise += register.taxPaise;
      let clientInvoices = affected.get(vendorGstin);
      if (!clientInvoices) {
        clientInvoices = { id: client.id, name: client.businessName, invoices: [] };
        affected.set(vendorGstin, clientInvoices);
        vendor.affectedClients.push(clientInvoices);
      }
      clientInvoices.invoices.push(invoice);
    }
  }
  return Array.from(vendors.values(), ({ vendor, exactValue, missingValue }) => {
    // Weight by register taxable value. Subtract 25 points times the missing value share.
    const exactShare = vendor.taxablePaise ? exactValue / vendor.taxablePaise : vendor.counts.EXACT / vendor.invoiceCount;
    const missingShare = vendor.taxablePaise ? missingValue / vendor.taxablePaise : vendor.counts.MISSING_2B / vendor.invoiceCount;
    vendor.score = Math.max(0, Math.min(100, Math.round(100 * exactShare - 25 * missingShare)));
    vendor.tier = vendor.score >= 85 ? "Reliable" : vendor.score >= 60 ? "Watch" : "High risk";
    return vendor;
  }).sort((a, b) => b.atRiskPaise - a.atRiskPaise || a.gstin.localeCompare(b.gstin));
}

export function vendorReminder(vendor: Vendor, lang: Lang): string {
  const t = VENDOR_TEXT[lang];
  return [
    `${t.greeting} ${vendor.name} (${vendor.gstin}),`,
    t.reminderRequest,
    ...vendor.affectedClients.flatMap(client => client.invoices.map(invoice =>
      `- ${client.name} · ${invoice.register.invoiceNumber} · ${t[invoice.status]}`)),
    t.reminderThanks,
  ].join("\n\n");
}
