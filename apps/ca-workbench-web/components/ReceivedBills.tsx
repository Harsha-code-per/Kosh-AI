"use client";
import { useEffect, useState } from "react";
import { currentSession } from "../lib/session";
import { call } from "../lib/tallyApi";
import { flagMessage } from "../lib/tallyFlow";

export type ReceivedBill = {
  invoice_id: string; supplier_name: string | null; counterparty_gstin: string | null; invoice_no: string; invoice_date: string;
  taxable_value: string; cgst_amt: string; sgst_amt: string; igst_amt: string; itc_eligibility: string | null;
  gstr2b_match_status: "EXACT" | "FUZZY" | "MISMATCH" | "MISSING_2B" | null; review_flags: string[]; received_at: string;
};

const MATCH = { EXACT: "Matched", FUZZY: "Near match", MISMATCH: "Amounts differ", MISSING_2B: "Not in 2B" } as const;
const paise = (value: string) => Math.round(Number(value) * 100);
const rupees = (value: number) => `₹${(value / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tax = (bill: ReceivedBill) => paise(bill.cgst_amt) + paise(bill.sgst_amt) + paise(bill.igst_amt);

/** What the owner sent: each bill with its GST, what the reader flagged and where it stands against GSTR-2B. */
export function ReceivedBills({ clientId, title = "Bills received" }: { clientId?: string; title?: string }) {
  const [bills, setBills] = useState<ReceivedBill[] | null>();
  useEffect(() => {
    const token = currentSession()?.token;
    if (!token) return;
    const controller = new AbortController();
    call<{ bills: ReceivedBill[] }>("bills/received", { token, signal: controller.signal, headers: clientId ? { "X-Client-Tenant": clientId } : {} })
      .then(data => setBills(data.bills), () => { if (!controller.signal.aborted) setBills(null); });
    return () => controller.abort();
  }, [clientId]);

  if (bills === undefined) return <section className="panel tally-step"><h2>{title}</h2><p role="status">Loading bills…</p></section>;
  if (bills === null) return <section className="panel tally-step"><h2>{title}</h2><p role="status">Bills are unavailable right now.</p></section>;
  const eligible = bills.filter(bill => bill.itc_eligibility === "ELIGIBLE" && !bill.review_flags.length);
  // s.16(2)(aa): credit is ready only once the bill is in 2B; unchecked bills wait for a match.
  const ready = eligible.filter(bill => bill.gstr2b_match_status === "EXACT" || bill.gstr2b_match_status === "FUZZY");
  const unchecked = eligible.filter(bill => !bill.gstr2b_match_status);
  const review = bills.filter(bill => bill.review_flags.length).length;
  const missing = bills.filter(bill => bill.gstr2b_match_status === "MISSING_2B" || bill.gstr2b_match_status === "MISMATCH").length;
  return <section className="panel tally-step"><h2>{title}</h2>
    {bills.length ? <>
      <p>{bills.length} bill{bills.length === 1 ? "" : "s"} · taxable {rupees(bills.reduce((sum, bill) => sum + paise(bill.taxable_value), 0))} ·
        GST {rupees(bills.reduce((sum, bill) => sum + tax(bill), 0))} · credit ready to claim {rupees(ready.reduce((sum, bill) => sum + tax(bill), 0))}
        {unchecked.length ? ` · ${rupees(unchecked.reduce((sum, bill) => sum + tax(bill), 0))} waiting for a 2B match` : ""}
        {review ? ` · ${review} need a check` : ""}{missing ? ` · ${missing} not settled with 2B` : ""}</p>
      <div className="table-region" role="region" aria-label={title} tabIndex={0}><table>
        <thead><tr><th scope="col">Supplier</th><th scope="col">Invoice</th><th scope="col">Date</th><th scope="col">Taxable</th>
          <th scope="col">CGST + SGST</th><th scope="col">IGST</th><th scope="col">Credit</th><th scope="col">2B</th><th scope="col">Check</th></tr></thead>
        <tbody>{bills.map(bill => <tr key={bill.invoice_id}>
          <th scope="row">{bill.supplier_name || "Unknown supplier"}<br /><small>{bill.counterparty_gstin ?? "No GSTIN"}</small></th>
          <td>{bill.invoice_no}</td><td>{new Date(bill.invoice_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
          <td>{rupees(paise(bill.taxable_value))}</td><td>{rupees(paise(bill.cgst_amt) + paise(bill.sgst_amt))}</td><td>{rupees(paise(bill.igst_amt))}</td>
          <td>{bill.itc_eligibility === "BLOCKED_17_5" ? "Blocked (s.17(5))" : bill.itc_eligibility === "ELIGIBLE" ? "Eligible" : bill.itc_eligibility ? "Not eligible" : "To be checked"}</td>
          <td>{bill.gstr2b_match_status ? MATCH[bill.gstr2b_match_status] : "Not checked"}</td>
          <td>{bill.review_flags.length ? bill.review_flags.map(flag => <span key={flag}>{flagMessage(flag)} </span>) : "OK"}</td>
        </tr>)}</tbody></table></div></> : <p>No bills yet. Bills the owner sends on WhatsApp appear here.</p>}
  </section>;
}
