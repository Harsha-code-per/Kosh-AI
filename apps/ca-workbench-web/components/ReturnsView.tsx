import { splitTax, totalTax, type TaxAmounts } from "../lib/gst/ledger";
import type { prepareReturns, Sale } from "../lib/gst/returns";
import { formatMoney } from "../lib/money";

type Returns = ReturnType<typeof prepareReturns>;
type Line = { count: number; taxablePaise: bigint; tax: TaxAmounts };
const signed = (s: Sale) => s.note === "C" ? -1n : 1n;
const saleTax = (sales: Sale[]) => sales.reduce((n, s) => n + signed(s) * totalTax(splitTax(s)), 0n);
const rs = (paise: bigint) => formatMoney(Number(paise));
const tax = (t: TaxAmounts) => t.IGST + t.CGST + t.SGST + t.UTGST;
const sum = (lines: Iterable<Line>) => [...lines].reduce((a, l) => ({ count: a.count + l.count, taxablePaise: a.taxablePaise + l.taxablePaise, tax: a.tax + tax(l.tax) }), { count: 0, taxablePaise: 0n, tax: 0n });
const heads = [["IGST", (t: TaxAmounts) => t.IGST], ["CGST", (t: TaxAmounts) => t.CGST], ["SGST / UTGST", (t: TaxAmounts) => t.SGST + t.UTGST]] as const;

/** Prepared GSTR-1 tables and GSTR-3B set-off. Figures for the CA to check; nothing is filed from here. */
export function ReturnsView({ returns: { gstr1, gstr3b } }: { returns: Returns }) {
  const notes = [...gstr1.cdnr, ...gstr1.cdnur];
  const nilCells = Object.values(gstr1.nil).flatMap(Object.values) as bigint[];
  const rows: [string, string, number, bigint, bigint | null][] = [
    ["4A", "B2B invoices, by customer GSTIN", sum(gstr1.b2b.values()).count, sum(gstr1.b2b.values()).taxablePaise, sum(gstr1.b2b.values()).tax],
    ["5", "B2C large: interstate, over ₹1 lakh", gstr1.b2cl.length, gstr1.b2cl.reduce((n, s) => n + s.taxablePaise, 0n), saleTax(gstr1.b2cl)],
    ["7", "B2C small, by state and rate", gstr1.b2cs.size, sum(gstr1.b2cs.values()).taxablePaise, sum(gstr1.b2cs.values()).tax],
    ["8", "Nil-rated, exempt and non-GST", nilCells.filter(v => v > 0n).length, nilCells.reduce((a, b) => a + b, 0n), null],
    ["9B", "Credit and debit notes", notes.length, notes.reduce((n, s) => n + signed(s) * s.taxablePaise, 0n), saleTax(notes)],
    ["12", "HSN summary lines", gstr1.hsn.size, sum(gstr1.hsn.values()).taxablePaise, sum(gstr1.hsn.values()).tax],
  ];
  const paidByCredit = (pick: (t: TaxAmounts) => bigint) => pick(gstr3b.outward.tax) - pick(gstr3b.cash);
  return <div className="returns">
    <h3>GSTR-1: sales, due on the 11th</h3>
    <div className="returns-scroll" role="region" aria-label="GSTR-1 tables" tabIndex={0}><table className="returns-g1">
      <thead><tr><th scope="col">Table</th><th scope="col">What goes in it</th><th scope="col">Records</th><th scope="col">Taxable value</th><th scope="col">Tax</th></tr></thead>
      <tbody>{rows.map(([no, label, count, taxable, t]) => <tr key={no}><td>{no}</td><td>{label}</td><td>{count}</td><td>{rs(taxable)}</td><td>{t === null ? "—" : rs(t)}</td></tr>)}</tbody>
    </table></div>
    <h3>GSTR-3B: tax to pay, due on the 20th</h3>
    <div className="returns-scroll" role="region" aria-label="GSTR-3B set-off" tabIndex={0}><table>
      <thead><tr><th scope="col">Line</th>{heads.map(([h]) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>
        <tr><td>3.1(a) Tax on sales</td>{heads.map(([h, f]) => <td key={h}>{rs(f(gstr3b.outward.tax))}</td>)}</tr>
        <tr><td>4 Credit on purchases (in 2B)</td>{heads.map(([h, f]) => <td key={h}>{rs(f(gstr3b.credit))}</td>)}</tr>
        <tr><td>Paid from credit</td>{heads.map(([h, f]) => <td key={h}>{rs(paidByCredit(f))}</td>)}</tr>
        <tr className="returns-cash"><td>6.1 Cash to pay</td>{heads.map(([h, f]) => <td key={h}>{rs(f(gstr3b.cash))}</td>)}</tr>
      </tbody>
    </table></div>
    <p><strong>Cash to pay: {rs(tax(gstr3b.cash))}</strong>. Nil and exempt sales {rs(gstr3b.nilExemptPaise)} go in 3.1(c); non-GST sales {rs(gstr3b.nonGstPaise)} in 3.1(e).
      {tax(gstr3b.blocked) > 0n && <> Credit not allowed, left out: {rs(tax(gstr3b.blocked))}.</>}</p>
    {gstr3b.steps.length > 0 && <ol className="returns-steps" aria-label="Set-off, in the legal order">{gstr3b.steps.map((s, i) =>
      <li key={i}>{s.from} credit pays {rs(s.amount)} of {s.to}</li>)}</ol>}
    <p className="muted">Set-off order: IGST credit first, on IGST, then CGST and SGST. CGST credit never pays SGST, and SGST credit never pays CGST. Filing needs the taxpayer&apos;s OTP on this exact draft.</p>
  </div>;
}
