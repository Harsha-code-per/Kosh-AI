"use client";

import { useState } from "react";
import { lateFee, type TurnoverSlab } from "../../../lib/compliance/lateFee";
import { COMPLIANCE_RULES } from "../../../lib/compliance/rules";
import { COMPLIANCE, fillCompliance } from "../../../lib/complianceText";
import type { Lang } from "../../../lib/ownerText";
import { paise, rupees } from "../../../lib/tallyFlow";

export function LateFeeCalculator({ lang }: { lang: Lang }) {
  const t = COMPLIANCE[lang];
  const [form, setForm] = useState<"GSTR-3B" | "GSTR-1">("GSTR-3B");
  const [nil, setNil] = useState(false);
  const [turnover, setTurnover] = useState<TurnoverSlab>("upTo1_5Cr");
  const [dueDate, setDueDate] = useState("2026-10-20");
  const [filedOn, setFiledOn] = useState("2026-11-19");
  const [paidOn, setPaidOn] = useState("");
  const [cash, setCash] = useState("100000");
  const hasInterest = form === "GSTR-3B" && !nil;
  let tax = 0n, result: ReturnType<typeof lateFee> | undefined;
  try {
    tax = hasInterest ? paise(cash) : 0n;
    result = lateFee({ form, nil, turnover, dueDate, filedOn, paidOn: hasInterest ? paidOn || filedOn : filedOn, netCashTaxPaise: tax });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
  }
  return <section className="panel no-print" aria-labelledby="late-fee-heading">
    <div className="panel-heading"><h2 id="late-fee-heading" tabIndex={-1}>{t.calculator}</h2></div>
    <div className="panel-body">
      <div className="compliance-fields">
        <label>{t.form}<select value={form} onChange={event => setForm(event.target.value as typeof form)}>
          <option>GSTR-3B</option><option>GSTR-1</option>
        </select></label>
        <label>{t.turnover}<select value={turnover} disabled={nil} onChange={event => setTurnover(event.target.value as TurnoverSlab)}>
          <option value="upTo1_5Cr">{t.slabLow}</option><option value="upTo5Cr">{t.slabMiddle}</option><option value="above5Cr">{t.slabHigh}</option>
        </select></label>
        <label>{t.dueDate}<input type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} required /></label>
        <label>{t.filedOn}<input type="date" value={filedOn} onChange={event => setFiledOn(event.target.value)} required /></label>
        <label>{t.paidOn}<input type="date" value={paidOn} disabled={!hasInterest} aria-describedby="payment-date-hint"
          onChange={event => setPaidOn(event.target.value)} /><small id="payment-date-hint">{t.sameDate}</small></label>
        <label>{t.cashTax}<input type="text" inputMode="decimal" maxLength={18} value={hasInterest ? cash : "0"} disabled={!hasInterest}
          onChange={event => setCash(event.target.value)} /></label>
        <label className="check-field"><input type="checkbox" checked={nil} onChange={event => setNil(event.target.checked)} />{t.nil}</label>
      </div>
      <div aria-live="polite">
        {result ? <>
          <dl className="compliance-results">
            <div><dt>{t.fee}</dt><dd className="money">{rupees(result.feePaise)}</dd></div>
            <div><dt>{t.interest}</dt><dd className="money">{rupees(result.interestPaise)}</dd></div>
            <div><dt>{t.total}</dt><dd className="money">{rupees(result.totalPaise)}</dd></div>
          </dl>
          <ol className="compliance-formulas footnote">
            <li>{fillCompliance(t.feeFormula, { days: result.feeDays, daily: rupees(result.dailyFeePaise), cap: rupees(result.capPaise) })}</li>
            <li>{form === "GSTR-1" ? t.noGstr1Interest : nil ? t.noNilInterest : fillCompliance(t.interestFormula, {
              tax: rupees(tax), rate: COMPLIANCE_RULES.lateFee.cashInterestPercent, days: result.interestDays, yearDays: COMPLIANCE_RULES.lateFee.yearDays,
            })}</li>
          </ol>
        </> : <p className="error-text">{t.calcInputError}</p>}
      </div>
    </div>
  </section>;
}
