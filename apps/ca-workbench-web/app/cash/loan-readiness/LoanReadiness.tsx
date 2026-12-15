"use client";

import { useState } from "react";
import { PrintButton, PrintFooter, PrintMetadata } from "../../../components/app/PrintButton";
import { useWorkbenchLanguage } from "../../../lib/assistantContext";
import { CASH } from "../../../lib/cashText";
import { demoReadiness } from "../../../lib/loan/demoData";
import { normalise, readiness, readinessLimits, type ReadinessInput } from "../../../lib/loan/readiness";
import { LOAN } from "../../../lib/loanText";
import { Gauge } from "../../../components/app/charts";
import { WORKBENCH } from "../../../lib/workbenchText";
import { decimalPaise } from "../../../lib/money";
import { paise } from "../../../lib/tallyFlow";

const numberFields = Object.keys(readinessLimits) as (keyof typeof readinessLimits)[];
const repaymentOptions = ["none", "on_time", "late"] as const;

export function LoanReadiness() {
  const { lang } = useWorkbenchLanguage(), t = LOAN[lang], demo = CASH[lang].demo;
  const [input, setInput] = useState(demoReadiness);
  const [turnover, setTurnover] = useState(decimalPaise(demoReadiness.annualTurnoverPaise));
  const [edited, setEdited] = useState(false);

  function update(next: Partial<ReadinessInput>) {
    setEdited(true);
    setInput(current => ({ ...current, ...next }));
  }

  let annualTurnoverPaise = 0n, invalidTurnover = false;
  try { annualTurnoverPaise = paise(turnover || "0"); }
  catch { invalidTurnover = true; }
  const { score, band, factors, fixes } = readiness({ ...input, annualTurnoverPaise });

  return <div className="cash compliance" lang={lang}>
    <header className="page-heading"><div>
      <h1>{t.title}</h1>
      {!edited && <span className="chip neutral no-print">{demo}</span>}
      <PrintMetadata source={edited ? undefined : demo} />
    </div><PrintButton /></header>

    <div className="cash-comparison loan-readiness">
      <section className="panel no-print" aria-labelledby="loan-inputs">
        <div className="panel-heading"><h2 id="loan-inputs">{t.inputs}</h2></div>
        <form className="panel-body" onSubmit={event => event.preventDefault()}>
          <div className="compliance-fields">
            {numberFields.map(key => <label key={key}>{t[key]}
              <input type="number" min={0} max={readinessLimits[key]} step={1}
                value={Number.isNaN(input[key]) ? "" : input[key]}
                onChange={event => update({ [key]: event.currentTarget.valueAsNumber })}
                onBlur={() => {
                  const value = normalise(input)[key];
                  if (!Number.isNaN(input[key]) && value !== input[key]) update({ [key]: value });
                }} />
            </label>)}
            <label>{t.annualTurnoverPaise}
              <input type="number" min={0} step="0.01" value={turnover} aria-invalid={invalidTurnover}
                aria-describedby={invalidTurnover ? "loan-turnover-error" : undefined}
                onChange={event => { setEdited(true); setTurnover(event.currentTarget.value); }} />
              {invalidTurnover && <span className="error-text" id="loan-turnover-error">{t.invalidTurnover}</span>}
            </label>
            {(["gstRegistered", "udyamRegistered"] as const).map(key => <label key={key}>{t[key]}
              <select value={input[key] ? "yes" : "no"} onChange={event => update({ [key]: event.currentTarget.value === "yes" })}>
                <option value="yes">{t.yes}</option><option value="no">{t.no}</option>
              </select>
            </label>)}
            <label>{t.repaymentHistory}
              <select value={input.repaymentHistory} onChange={event => update({ repaymentHistory: event.currentTarget.value as ReadinessInput["repaymentHistory"] })}>
                {repaymentOptions.map(option => <option key={option} value={option}>{t[option]}</option>)}
              </select>
            </label>
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="loan-score">
        <div className="panel-heading"><h2 id="loan-score">{t.score}</h2></div>
        <div className="panel-body">
          <div role="status"><Gauge lang={lang} title={WORKBENCH[lang].chartLoan} unit={WORKBENCH[lang].unitPoints} max={100} caption={t[band]}
            data={[{ label: t.score, value: score, tone: band === "ready" ? "good" : band === "almost" ? "watch" : "risk" }]} /></div>
          <ul className="loan-factors">{factors.map(({ id, points, max }) => <li key={id}>
            <label htmlFor={`loan-factor-${id}`}><span>{t[id]}</span><span aria-hidden="true">{points}/{max}</span></label>
            <meter id={`loan-factor-${id}`} min={0} max={max} value={points} low={max / 2} high={max * 3 / 4} optimum={max} />
          </li>)}</ul>
          <h3>{t.fixes}</h3>
          {fixes.length ? <ol className="cash-list">{fixes.map(fix => <li key={fix.factorId}>
            {t[fix.actionKey]} <strong>(+{fix.recoverablePoints} {t.points})</strong>
          </li>)}</ol> : <p>{t.noFixes}</p>}
          <p className="footnote">{t.caveat}</p>
        </div>
      </section>
    </div>
    <PrintFooter />
  </div>;
}
