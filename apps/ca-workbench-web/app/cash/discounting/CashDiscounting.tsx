"use client";

import { useMemo, useRef, useState } from "react";
import { useAssistantFacts, useWorkbenchLanguage } from "../../../lib/assistantContext";
import type { AssistantFacts } from "../../../lib/assistantFacts";
import { demoBusiness, demoForecast } from "../../../lib/cash/demoData";
import { DAY_COUNT, defaultBid, discount } from "../../../lib/cash/discount";
import { forecast, latePayables, type Receivable } from "../../../lib/cash/forecast";
import { CASH } from "../../../lib/cashText";
import { addDays, dateMs, dayDifference } from "../../../lib/compliance/dates";
import { decimalPaise } from "../../../lib/money";
import { paise, rupees } from "../../../lib/tallyFlow";
import { displayDate } from "../../compliance/presentation";
import { StackedBarChart } from "../../../components/app/charts";
import { WORKBENCH } from "../../../lib/workbenchText";
import { AmountField, BidFields, CashTable, PaymentRisks } from "../presentation";

const baseline = forecast(demoForecast);
const baselineRisk = latePayables(baseline, demoForecast.openingPaise);
const { start, receivables } = demoForecast;

function invoiceFields(row: Receivable) {
  return { id: row.id, face: decimalPaise(row.amountPaise), days: String(dayDifference(row.date, start)), accepted: start };
}

export function CashDiscounting() {
  const { lang } = useWorkbenchLanguage(), t = CASH[lang], w = WORKBENCH[lang];
  const [invoice, setInvoice] = useState(() => invoiceFields(receivables[3]));
  const [bid, setBid] = useState(defaultBid);
  const heading = useRef<HTMLHeadingElement>(null);

  const result = useMemo(() => {
    try {
      if (!/^\d{1,6}$/.test(invoice.days)) return null;
      const face = paise(invoice.face), remainingDays = Number(invoice.days);
      const paymentDate = addDays(invoice.accepted, remainingDays);
      dateMs(paymentDate);
      const estimate = discount({ ...bid, facePaise: face, remainingDays, acceptDate: invoice.accepted });
      const bringsCashForward = estimate.netPaise > 0n && estimate.arrivalDate < paymentDate;
      const row = receivables.find(row => row.id === invoice.id && row.date === paymentDate && row.amountPaise === face);
      const modeled = row && invoice.accepted >= start;
      const scenario = modeled && bringsCashForward
        ? forecast(demoForecast, [{ id: row.id, ...estimate }]) : null;
      const risk = scenario ? latePayables(scenario, demoForecast.openingPaise) : baselineRisk;
      return { face, paymentDate, estimate, bringsCashForward, modeled, scenario, risk };
    } catch {
      return null;
    }
  }, [invoice, bid]);

  useAssistantFacts(useMemo<AssistantFacts | null>(() => result ? ({
    topic: t.discounting,
    items: [
      { key: "net_proceeds", label: t.net, value: decimalPaise(result.estimate.netPaise), unit: "INR" },
      { key: "plan_cost", label: t.cost, value: decimalPaise(result.estimate.costPaise), unit: "INR" },
      { key: "cash_arrival", label: t.arrival, value: result.estimate.arrivalDate, unit: "date" },
      ...(result.modeled ? [
        { key: "lowest_balance", label: t.before + " · " + t.minimum, value: decimalPaise(baseline.minimumPaise), unit: "INR" as const },
        { key: "shortfall_week", label: t.before + " · " + t.shortfallWeek, value: baseline.shortfallWeek ?? t.noShortfall,
          unit: baseline.shortfallWeek ? "count" as const : "text" as const },
      ] : []),
      ...(result.scenario ? [{ key: "post_plan_minimum", label: t.now + " · " + t.minimum,
        value: decimalPaise(result.scenario.minimumPaise), unit: "INR" as const }] : []),
    ],
  }) : null, [result, t]));

  const estimate = result?.estimate;
  const selected = receivables.find(row => row.id === invoice.id);
  return <div className="cash compliance" lang={lang}>
    <header className="page-heading"><div>
      <h1>{t.discounting}</h1>
      <p className="footnote">{t.caveat}</p>
    </div></header>

    <section className="panel">
      <div className="panel-heading"><h2 ref={heading} tabIndex={-1}>{t.calc}</h2></div>
      <div className="panel-body">
        {result?.modeled && selected && <p className="muted">{t.demo} · {selected.label}</p>}
        <div className="compliance-fields">
          <AmountField label={t.face} value={invoice.face} onChange={face => setInvoice({ ...invoice, face })} />
          <label>{t.term}<input inputMode="numeric" maxLength={6} value={invoice.days}
            onChange={e => setInvoice({ ...invoice, days: e.target.value })} /></label>
          <label>{t.accept}<input type="date" value={invoice.accepted}
            onChange={e => setInvoice({ ...invoice, accepted: e.target.value })} /></label>
        </div>
        <p className="footnote">{t.illustrative}</p>
        <BidFields {...{ t, bid }} onChange={setBid} />
        {result && estimate ? <>
          <dl className="compliance-results" aria-live="polite">
            <div><dt>{t.net}</dt><dd>{rupees(estimate.netPaise)}</dd></div>
            <div><dt>{t.arrival}</dt><dd>{displayDate(estimate.arrivalDate, lang)}</dd></div>
            <div><dt>{t.effective}</dt><dd>{estimate.effectiveRate === null ? "—" : decimalPaise(estimate.effectiveRate) + "%"}</dd></div>
          </dl>
          <details open>
            <summary>{t.calculation}</summary>
            <p className="footnote">{t.dayCount}</p>
            <ol className="compliance-formulas cash-list">
              <li>{t.discount} = {rupees(result.face)} × {bid.annualRate}% × {Number(invoice.days)} ÷ {DAY_COUNT} = {rupees(estimate.discountPaise)}</li>
              <li>{t.fees} = {rupees(result.face)} × {bid.feeRate}% + {rupees(paise(bid.flatFee))} = {rupees(estimate.feesPaise)}</li>
              <li>{t.tax} = {rupees(estimate.feesPaise)} × {bid.gstRate}% = {rupees(estimate.taxPaise)}</li>
              <li>{t.cost} = {rupees(estimate.discountPaise)} + {rupees(estimate.feesPaise)} + {rupees(estimate.taxPaise)} = {rupees(estimate.costPaise)}</li>
              <li>{t.net} = {rupees(result.face)} − {rupees(estimate.costPaise)} = {rupees(estimate.netPaise)}</li>
            </ol>
          </details>
        </> : <p className="error-text" role="status">{t.invalid}</p>}
      </div>
    </section>

    {result && estimate && <section className="panel">
      <div className="panel-heading"><h2>{t.compare}</h2></div>
      <div className="panel-body">
        <div className="cash-comparison cash-choices">
          <div><h3>{t.wait}</h3><dl className="compliance-results">
            <div><dt>{t.arrival}</dt><dd>{displayDate(result.paymentDate, lang)}</dd></div>
            <div><dt>{t.net}</dt><dd>{rupees(result.face)}</dd></div>
            <div><dt>{t.cost}</dt><dd>{rupees(0n)}</dd></div>
          </dl></div>
          <div><h3>{t.now}</h3><dl className="compliance-results">
            <div><dt>{t.arrival}</dt><dd>{displayDate(estimate.arrivalDate, lang)}</dd></div>
            <div><dt>{t.net}</dt><dd>{rupees(estimate.netPaise)}</dd></div>
            <div><dt>{t.cost}</dt><dd>{rupees(estimate.costPaise)}</dd></div>
          </dl></div>
        </div>
        {estimate.netPaise > 0n && <StackedBarChart lang={lang} title={w.chartDiscount} unit={w.unitRupees} data={([
          [t.net, estimate.netPaise, "good"], [t.discount, estimate.discountPaise, "risk"], [t.fees, estimate.feesPaise, "watch"], [t.tax, estimate.taxPaise, undefined],
        ] as const).map(([label, value, tone]) => ({ label, value: Math.round(Number(value) / 100), tone }))} />}
        {!result.bringsCashForward && <p className="cash-gap">{t.noAdvance}</p>}
        {result.modeled && result.scenario ? <>
          <p className="footnote">{t.demoRisk}</p>
          <details>
            <summary>{t.risk} · {baselineRisk.length} → {result.risk.length}</summary>
            <div className="cash-comparison cash-risks">
              <div><h3>{t.wait}</h3><PaymentRisks risks={baselineRisk} {...{ t, lang }} /></div>
              <div><h3>{t.now}</h3><PaymentRisks risks={result.risk} {...{ t, lang }} /></div>
            </div>
          </details>
        </> : !result.modeled && <p className="footnote">{t.riskContext}</p>}
      </div>
    </section>}

    <section className="panel">
      <div className="panel-heading"><div><h2>{t.receivables}</h2><p className="footnote">{t.demo} · {demoBusiness}</p></div></div>
      <CashTable title={t.receivables + " · " + t.demo} headings={[t.name, t.due, t.face, t.estimate]}>
        {receivables.map(row => <tr key={row.id}>
          <th scope="row">{row.label} <small>{row.id}</small></th>
          <td>{displayDate(row.date, lang)}</td><td className="money">{rupees(row.amountPaise)}</td>
          <td><button type="button" onClick={() => {
            setInvoice(invoiceFields(row));
            heading.current?.focus();
          }}>{t.estimate}<span className="sr-only"> · {row.label} {row.id}</span></button></td>
        </tr>)}
      </CashTable>
    </section>
    <section className="panel">
      <details className="panel-body"><summary>{t.how}</summary><p>{t.steps}</p><p className="footnote">{t.caveat}</p></details>
    </section>
  </div>;
}
