import type { Client, Invoice, InvoiceStatus, RegisterValues } from "./mock.ts";
import { decimalPaise } from "./money.ts";
import { ApiError, call } from "./tallyApi.ts";

export type ReconRow = { inv_no: string; gstin: string; status: InvoiceStatus };
type ReconResult = { rows: ReconRow[]; eligible_itc: string | number; deferred_itc: string | number };
type ReconError = "signInToVerify" | "verificationForbidden" | "verificationUnavailable";

function record(gstin: string, values: RegisterValues) {
  return { gstin, inv_no: values.invoiceNumber, taxable: decimalPaise(values.taxablePaise), tax: decimalPaise(values.taxPaise), pos: "" };
}

export function reconciliationBody(client: Client) {
  return {
    return_period: client.returnPeriod,
    purchases: client.invoices.map(invoice => record(invoice.vendorGstin, invoice.register)),
    gstr2b: client.invoices.flatMap(invoice => invoice.gstr2b ? [record(invoice.vendorGstin, invoice.gstr2b)] : []),
  };
}

export function compareInvoice(invoice: Invoice, rows: ReconRow[]) {
  const status = rows.find(row => row.inv_no === invoice.register.invoiceNumber && row.gstin === invoice.vendorGstin)?.status;
  return { status, disagrees: status !== undefined && status !== invoice.status };
}

function isAmount(value: unknown) {
  return typeof value === "number" ? Number.isFinite(value) : typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value);
}

export async function verifyReconciliation(client: Client, token?: string): Promise<{ result: ReconResult } | { error: ReconError }> {
  if (!token) return { error: "signInToVerify" };
  try {
    const result = await call<ReconResult>(`gst/${encodeURIComponent(client.gstin)}/reconcile-2b`, {
      method: "POST", token, body: reconciliationBody(client), signal: AbortSignal.timeout(10000),
    });
    if (!Array.isArray(result?.rows) || !isAmount(result.eligible_itc) || !isAmount(result.deferred_itc) ||
      !result.rows.every(row => typeof row?.inv_no === "string" && typeof row.gstin === "string" &&
        ["EXACT", "FUZZY", "MISMATCH", "MISSING_2B"].includes(row.status))) return { error: "verificationUnavailable" };
    return { result };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { error: "signInToVerify" };
    if (error instanceof ApiError && error.status === 403) return { error: "verificationForbidden" };
    return { error: "verificationUnavailable" };
  }
}
