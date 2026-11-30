"use client";

import { useState, type FormEvent } from "react";
import { financialYearEnd } from "../../../lib/compliance/dates";
import type { SupplierInvoice } from "../../../lib/compliance/demoData";
import { msme43bh } from "../../../lib/compliance/msme43bh";
import { COMPLIANCE } from "../../../lib/complianceText";
import type { Lang } from "../../../lib/ownerText";
import { paise } from "../../../lib/tallyFlow";
import { isSupplierSize, isSupplierType, supplierSizes, supplierTypes } from "./sessionInvoices";

export function AddInvoice({ lang, asOf, onAdd }: { lang: Lang; asOf: string; onAdd: (invoice: SupplierInvoice) => boolean }) {
  const t = COMPLIANCE[lang];
  const [written, setWritten] = useState(false);
  const [message, setMessage] = useState<"invalidInvoice" | "saved" | "storageError">();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const supplier = field("supplier"), supplierType = field("supplierType"), size = field("size");
    const invoiceDate = field("invoiceDate"), acceptanceDate = field("acceptanceDate") || undefined;
    try {
      if (!supplier || !isSupplierType(supplierType) || !isSupplierSize(size) ||
          invoiceDate > asOf || (acceptanceDate && acceptanceDate > asOf)) throw new RangeError();
      const invoice: SupplierInvoice = {
        id: `SESSION-${crypto.randomUUID()}`, supplier, supplierType, size, udyam: data.has("udyam"),
        invoiceDate, acceptanceDate, paymentDate: field("paymentDate") || undefined,
        taxablePaise: Number(paise(field("taxable"))),
        agreement: written ? { kind: "written", creditDays: Number(field("creditDays")) } : { kind: "none" },
      };
      msme43bh(invoice, { asOf, financialYearEnd: financialYearEnd(asOf) });
      setMessage(onAdd(invoice) ? "saved" : "storageError");
      form.reset();
      setWritten(false);
    } catch {
      setMessage("invalidInvoice");
    }
  }

  return <details className="compliance-invoice-form no-print">
    <summary>{t.addInvoice}</summary>
    <form onSubmit={submit}>
      <div className="compliance-fields">
        <label>{t.supplier}<input name="supplier" required maxLength={100} /></label>
        <label>{t.supplierType}<select name="supplierType">{supplierTypes.map(value => <option key={value} value={value}>{t[value]}</option>)}</select></label>
        <label>{t.supplierSize}<select name="size">{supplierSizes.map(value => <option key={value} value={value}>{t[value]}</option>)}</select></label>
        <label>{t.invoiceDate}<input name="invoiceDate" type="date" min="1901-01-01" max={asOf} defaultValue={asOf} required /></label>
        <label>{t.acceptanceDate}<input name="acceptanceDate" type="date" min="1901-01-01" max={asOf} aria-describedby="acceptance-hint" />
          <small id="acceptance-hint">{t.acceptanceDefault}</small></label>
        <label>{t.paidDate}<input name="paymentDate" type="date" min="1901-01-01" max={asOf} aria-describedby="invoice-payment-hint" />
          <small id="invoice-payment-hint">{t.paymentDefault}</small></label>
        <label>{t.taxable}<input name="taxable" inputMode="decimal" required maxLength={17} pattern="[0-9]+(\.[0-9]{1,2})?" /></label>
        <label>{t.written}<select value={written ? "written" : "none"} onChange={event => setWritten(event.target.value === "written")}>
          <option value="none">{t.noAgreement}</option><option value="written">{t.written}</option>
        </select></label>
        {written && <label>{t.writtenDays}<input name="creditDays" type="number" step="1" min="1" max={Number.MAX_SAFE_INTEGER} required /></label>}
        <label className="check-field"><input name="udyam" type="checkbox" defaultChecked />{t.udyam}</label>
      </div>
      <button className="primary" type="submit">{t.saveInvoice}</button>
      <p role="status" className={message === "invalidInvoice" ? "error-text" : "muted"}>{message && t[message]}</p>
    </form>
  </details>;
}
