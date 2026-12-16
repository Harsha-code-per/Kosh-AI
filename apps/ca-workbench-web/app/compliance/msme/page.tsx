"use client";

import { useEffect, useMemo, useState } from "react";
import { PrintButton, PrintFooter, PrintMetadata } from "../../../components/app/PrintButton";
import { SaveToAccount } from "../../../components/app/SaveToAccount";
import { useAssistantFacts, useWorkbenchLanguage } from "../../../lib/assistantContext";
import type { AssistantFacts } from "../../../lib/assistantFacts";
import { addMonths, financialYearEnd } from "../../../lib/compliance/dates";
import { DEMO_AS_OF, demoInvoices, type SupplierInvoice } from "../../../lib/compliance/demoData";
import { msme43bh, type MsmeStatus } from "../../../lib/compliance/msme43bh";
import { HorizontalBarChart, StackedBarChart, type Tone } from "../../../components/app/charts";
import { WORKBENCH } from "../../../lib/workbenchText";
import { COMPLIANCE_RULES } from "../../../lib/compliance/rules";
import { COMPLIANCE, fillCompliance } from "../../../lib/complianceText";
import { decimalPaise, formatMoney } from "../../../lib/money";
import { paise, rupees } from "../../../lib/tallyFlow";
import { useWorkspace } from "../../../lib/useWorkspace";
import Loading from "../loading";
import { displayDate, StatusChip } from "../presentation";
import { AddInvoice } from "./AddInvoice";
import { parseAddedInvoices, readSessionInvoices, sessionKey, validAssessmentDate } from "./sessionInvoices";

const filters = ["all", "dueSoon", "overdue", "riskFilter"] as const;
const rules = COMPLIANCE_RULES.msme;

function validRate(rate: string) {
  try { return paise(rate) <= 10_000n; } catch { return false; }
}

const statusTone: Partial<Record<MsmeStatus, Tone>> = { paidOnTime: "good", upcoming: "good", dueSoon: "watch", paidLate: "risk", overdue: "risk" };
const statusOrder: MsmeStatus[] = ["paidOnTime", "upcoming", "dueSoon", "overdue", "paidLate", "notApplicable"];

export default function MsmePage() {
  const { lang } = useWorkbenchLanguage(), t = COMPLIANCE[lang], w = WORKBENCH[lang];
  const [session, setSession] = useState<{ asOf: string; invoices: SupplierInvoice[] } | null>(null);
  const [filter, setFilter] = useState<typeof filters[number]>("all");
  const [year, setYear] = useState<"current" | "previous">("current");
  const [taxRate, setTaxRate] = useState<string>(rules.defaultTaxRate);
  const [showInterest, setShowInterest] = useState(false);
  const [bankRate, setBankRate] = useState<string>(rules.defaultBankRate);
  useEffect(() => {
    let stored = null;
    try {
      const value = sessionStorage.getItem(sessionKey);
      if (value) stored = readSessionInvoices(value);
    } catch {}
    setSession(stored ?? { asOf: DEMO_AS_OF, invoices: [] });
  }, []);

  const hasTaxRate = validRate(taxRate), hasBankRate = validRate(bankRate);
  const asOf = session?.asOf ?? DEMO_AS_OF;
  const added = session?.invoices;
  const invoiceData = useMemo(() => added?.length ? { items: added } : undefined, [added]);
  const workspace = useWorkspace({ feature: "saveMsme", kind: "msme_invoice", id: "added" }, invoiceData, ({ items }) => {
    saveSession({ asOf, invoices: items });
  }, data => {
    if (!Array.isArray(data.items)) return;
    const items = parseAddedInvoices(data.items, asOf);
    if (items.length === data.items.length) return { items };
  }, { ready: !!session });
  const currentCutoff = financialYearEnd(asOf);
  const previousCutoff = addMonths(currentCutoff, -12);
  const cutoff = year === "current" ? currentCutoff : previousCutoff;
  const rows = useMemo(() => {
    if (!session) return [];
    return [...demoInvoices, ...session.invoices]
      .filter(invoice => (invoice.acceptanceDate ?? invoice.invoiceDate) <= asOf)
      .map(invoice => ({ invoice, ...msme43bh({ ...invoice, paymentDate: invoice.paymentDate && invoice.paymentDate <= asOf ? invoice.paymentDate : undefined }, {
        asOf, financialYearEnd: cutoff, taxRate: hasTaxRate ? taxRate : "0", bankRate: showInterest && hasBankRate ? bankRate : undefined,
      }) }));
  }, [session, asOf, cutoff, hasTaxRate, taxRate, showInterest, hasBankRate, bankRate]);

  const amounts = rows.reduce((totals, row) => ({
    risk: totals.risk + BigInt(row.amountAtRiskPaise), tax: totals.tax + BigInt(row.taxEffectPaise),
  }), { risk: 0n, tax: 0n });
  const riskCount = rows.filter(row => row.disallowanceRisk).length;
  const overdueCount = rows.filter(row => row.status === "overdue").length;
  const nextDue = rows.filter(row => row.status === "dueSoon" || row.status === "upcoming").map(row => row.dueDate!).sort()[0];

  useAssistantFacts(useMemo<AssistantFacts | null>(() => session ? ({ topic: t.msmeTitle, items: [
    { key: "amount_at_risk", label: t.riskAmount, value: decimalPaise(amounts.risk), unit: "INR" },
    ...(nextDue ? [{ key: "next_due_date", label: t.nextDue, value: nextDue, unit: "date" as const }] : []),
    { key: "overdue", label: t.overdue, value: overdueCount, unit: "count" },
    { key: "invoice_count", label: t.invoiceCount, value: rows.length, unit: "count" },
    { key: "risk_invoice_count", label: t.riskInvoiceCount, value: riskCount, unit: "count" },
    ...(hasTaxRate ? [{ key: "estimated_tax_effect", label: t.taxEffect, value: decimalPaise(amounts.tax), unit: "INR" as const }] : []),
  ] }) : null, [session, t, amounts.risk, amounts.tax, nextDue, overdueCount, rows.length, riskCount, hasTaxRate]));

  function saveSession(next: NonNullable<typeof session>) {
    setSession(next);
    try { sessionStorage.setItem(sessionKey, JSON.stringify(next)); return true; } catch { return false; }
  }

  if (!session) return <Loading />;
  const visible = rows.filter(row => filter === "all" || (filter === "riskFilter" ? row.disallowanceRisk : row.status === filter));

  return <div className="compliance" lang={lang}>
    <header className="page-heading"><div>
      <h1>{t.msmeTitle}</h1><span className="chip neutral no-print">{t.demo}</span>
      <PrintMetadata source={t.demo} />
      <p className="print-only">{fillCompliance(t.asOf, { date: displayDate(asOf, lang) })}</p>
      <p className="muted">Income Tax Act section 43B(h) · MSMED Act section 15</p><p className="footnote">{t.caveat}</p>
    </div><div className="export-heading-actions no-print"><label>{t.asOfInput}<input type="date" value={asOf} min="1901-01-01" max="9998-12-31" onChange={event => {
      if (validAssessmentDate(event.target.value)) saveSession({ ...session, asOf: event.target.value });
    }} /></label><PrintButton /></div></header>

    <section className="panel risk-banner" aria-labelledby="risk-heading">
      <div className="panel-heading">
        <div>
          <h2 id="risk-heading">{t.riskBanner}</h2>
          <strong className="money" aria-live="polite">{rupees(amounts.risk)}</strong>
          <p className="muted">{fillCompliance(t.cutoff, { date: displayDate(cutoff, lang) })}</p>
          <p className="footnote">{t.projection}</p>
        </div>
        <div className="risk-controls">
          <label className="no-print">{t.financialYearEnd}<select value={year} onChange={event => setYear(event.target.value as typeof year)}>
            <option value="current">{displayDate(currentCutoff, lang)}</option>
            <option value="previous">{displayDate(previousCutoff, lang)}</option>
          </select></label>
          <label className="no-print">{t.taxRate}<input inputMode="decimal" maxLength={6} value={taxRate} aria-invalid={!hasTaxRate}
            aria-describedby={hasTaxRate ? undefined : "tax-rate-error"} onChange={event => setTaxRate(event.target.value)} /></label>
          {!hasTaxRate && <p className="error-text" id="tax-rate-error">{t.rateError}</p>}
          <dl className="compliance-results" aria-live="polite">
            <div><dt>{t.taxEffect}</dt><dd className="money">{hasTaxRate ? rupees(amounts.tax) : "—"}</dd></div>
          </dl>
        </div>
      </div>
    </section>

    <div className="charts-grid">
      <StackedBarChart lang={lang} title={w.chartMsmeStatus} unit={w.invoiceCount} data={statusOrder.map(status => ({ label: t[status], value: rows.filter(row => row.status === status).length, tone: statusTone[status] })).filter(d => d.value > 0)} />
      {amounts.risk > 0n && <HorizontalBarChart lang={lang} title={w.chartMsmeRisk} unit={w.unitRupees} data={[...Map.groupBy(rows.filter(row => BigInt(row.amountAtRiskPaise) > 0n), row => row.invoice.supplier)]
        .map(([label, items]) => ({ label, value: Number(items.reduce((sum, row) => sum + BigInt(row.amountAtRiskPaise), 0n)) / 100 })).map(d => ({ ...d, value: Math.round(d.value) }))
        .sort((a, b) => b.value - a.value).slice(0, 6).map((d, i) => ({ ...d, highlight: i === 0 }))} />}
    </div>

    <section className="panel" aria-labelledby="invoice-heading">
      <div className="panel-heading"><h2 id="invoice-heading">{t.supplierInvoices}</h2></div>
      <div className="panel-body">
        <AddInvoice {...{ lang, asOf }} onAdd={invoice => {
          setFilter("all");
          return saveSession({ ...session, invoices: [...session.invoices, invoice] });
        }} />
        <SaveToAccount {...{ lang, workspace }} />
        <div className="compliance-controls">
          <label className="check-field"><input type="checkbox" checked={showInterest}
            onChange={event => setShowInterest(event.target.checked)} />{t.showInterest}</label>
          {showInterest && <label>{t.bankRate}<input inputMode="decimal" maxLength={6} value={bankRate} aria-invalid={!hasBankRate}
            aria-describedby={hasBankRate ? "bank-note" : "bank-rate-error"} onChange={event => setBankRate(event.target.value)} /></label>}
        </div>
        {showInterest && <p className="footnote" id="bank-note">{t.bankNote}</p>}
        {showInterest && !hasBankRate && <p className="error-text" id="bank-rate-error">{t.rateError}</p>}
      </div>
      <div className="filters" role="group" aria-label={t.supplierInvoices}>
        {filters.map(value => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{t[value]}</button>)}
      </div>
      {visible.length === 0 ? <p className="empty" role="status">{t.noInvoices}</p> :
        <div className="table-region" role="region" aria-label={t.supplierInvoices} tabIndex={0}>
          <table>
            <caption className="sr-only">{t.supplierInvoices}</caption>
            <thead><tr>{[t.supplier, t.dueDate, t.status, t.days, t.riskAmount, ...(showInterest ? [t.indicativeInterest] : []), t.dueDetails]
              .map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{visible.map(row => {
              const { invoice, status, dueDate, daysOverdue, daysLeft, creditDays, acceptanceDate, amountAtRiskPaise, indicativeInterestPaise } = row;
              const paid = invoice.paymentDate && invoice.paymentDate <= asOf;
              return <tr key={invoice.id}>
                <th scope="row"><strong>{invoice.supplier}</strong><small>{invoice.id.startsWith("DEMO-") ? t.demo : t.added}</small>
                  <small><time dateTime={invoice.invoiceDate}>{displayDate(invoice.invoiceDate, lang)}</time></small></th>
                <td>{dueDate ? <time dateTime={dueDate}>{displayDate(dueDate, lang)}</time> : "—"}</td>
                <td><StatusChip {...{ lang, status }} /></td>
                <td>{daysOverdue > 0 ? fillCompliance(t.daysOverdue, { days: daysOverdue })
                  : dueDate && !paid ? fillCompliance(t.daysLeft, { days: daysLeft }) : "—"}</td>
                <td className="money">{formatMoney(amountAtRiskPaise)}</td>
                {showInterest && <td className="money">{indicativeInterestPaise !== null && dueDate ? rupees(indicativeInterestPaise) : "—"}</td>}
                <td><details><summary>{t.dueDetails}<span className="sr-only"> · {invoice.supplier}</span></summary>
                  {dueDate ? <>
                    <p>{invoice.agreement.kind === "written" ? t.written : t.noAgreement}</p>
                    <p>{fillCompliance(t.term, { date: displayDate(acceptanceDate, lang), days: creditDays, due: displayDate(dueDate, lang) })}</p>
                    {invoice.agreement.kind === "written" && invoice.agreement.creditDays > creditDays &&
                      <p>{fillCompliance(t.capped, { days: creditDays })}</p>}
                  </> : <p>{t.exclusion}</p>}
                  <p>{t.taxable} · {formatMoney(invoice.taxablePaise)}</p>
                  <p>{paid && invoice.paymentDate ? <>{t.paidDate} · <time dateTime={invoice.paymentDate}>{displayDate(invoice.paymentDate, lang)}</time></> : t.unpaid}</p>
                </details></td>
              </tr>;
            })}</tbody>
          </table>
        </div>}
    </section>
    <PrintFooter />
  </div>;
}
