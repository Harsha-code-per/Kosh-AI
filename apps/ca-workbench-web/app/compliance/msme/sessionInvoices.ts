import { dateMs, financialYearEnd } from "../../../lib/compliance/dates.ts";
import type { SupplierInvoice } from "../../../lib/compliance/demoData.ts";
import { msme43bh } from "../../../lib/compliance/msme43bh.ts";
import { workspaceTabKeys } from "../../../lib/workspacePrefs.ts";

export const sessionKey = workspaceTabKeys.msme;
export const supplierTypes = ["manufacturer", "service", "trader"] as const;
export const supplierSizes = ["micro", "small", "medium", "large"] as const;

export const isSupplierType = (value: unknown): value is typeof supplierTypes[number] =>
  supplierTypes.some(type => type === value);
export const isSupplierSize = (value: unknown): value is typeof supplierSizes[number] =>
  supplierSizes.some(size => size === value);

export function validAssessmentDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= "1901-01-01" && date <= "9998-12-31" && validDate(date);
}

function validDate(date: string) {
  try { dateMs(date); return true; } catch { return false; }
}

export function readSessionInvoices(json: string) {
  const session: unknown = JSON.parse(json);
  if (!session || typeof session !== "object" || !("asOf" in session) || typeof session.asOf !== "string" ||
      !validAssessmentDate(session.asOf) || !("invoices" in session) || !Array.isArray(session.invoices)) return null;

  return { asOf: session.asOf, invoices: parseAddedInvoices(session.invoices, session.asOf) };
}

export function parseAddedInvoices(entries: unknown[], asOf: string) {
  const invoices: SupplierInvoice[] = [];
  const ids = new Set<string>();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const { id, supplier, supplierType, size, udyam, invoiceDate, acceptanceDate, paymentDate, taxablePaise, agreement } = entry as Partial<SupplierInvoice>;
    if (typeof id !== "string" || !id.startsWith("SESSION-") || ids.has(id) || typeof supplier !== "string" || !supplier.trim() ||
        !isSupplierType(supplierType) || !isSupplierSize(size) || typeof udyam !== "boolean" ||
        typeof invoiceDate !== "string" || (acceptanceDate !== undefined && typeof acceptanceDate !== "string") ||
        (paymentDate !== undefined && typeof paymentDate !== "string") || typeof taxablePaise !== "number" || !agreement ||
        (agreement.kind !== "none" && agreement.kind !== "written")) continue;
    const invoice = { id, supplier, supplierType, size, udyam, invoiceDate, acceptanceDate, paymentDate, taxablePaise,
      agreement: agreement.kind === "none" ? { kind: "none" as const } : { kind: "written" as const, creditDays: agreement.creditDays } };
    try {
      const latest = [asOf, invoiceDate, acceptanceDate ?? "", paymentDate ?? ""].sort().at(-1)!;
      msme43bh(invoice, { asOf: latest, financialYearEnd: financialYearEnd(latest) });
      ids.add(id);
      invoices.push(invoice);
    } catch { continue; }
  }
  return invoices;
}
