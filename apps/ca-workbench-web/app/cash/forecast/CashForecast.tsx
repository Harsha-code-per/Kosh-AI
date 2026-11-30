"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PrintButton, PrintFooter, PrintMetadata } from "../../../components/app/PrintButton";
import { SaveToAccount } from "../../../components/app/SaveToAccount";
import { useAssistantFacts, useWorkbenchLanguage } from "../../../lib/assistantContext";
import type { AssistantFacts } from "../../../lib/assistantFacts";
import { advice } from "../../../lib/cash/advice";
import { demoBusiness, demoForecast } from "../../../lib/cash/demoData";
import { forecast, payableDate } from "../../../lib/cash/forecast";
import { CASH } from "../../../lib/cashText";
import { decimalPaise } from "../../../lib/money";
import { rupees } from "../../../lib/tallyFlow";
import { useWorkspace } from "../../../lib/useWorkspace";
import { workspaceJson } from "../../../lib/workspace";
import { displayDate } from "../../compliance/presentation";
import { AmountField, BidFields, ForecastChart, PaymentRisks } from "../presentation";
import { defaults, emptyRow, maxDelay, parseScenario, readScenario, sessionKey, type Draft, type Scenario } from "./scenario";

const start = demoForecast.start;
const initial: Scenario = { draft: defaults, applied: false };

export function CashForecast() {
  const { lang } = useWorkbenchLanguage(), t = CASH[lang];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [applied, setApplied] = useState(false);
  const [hasScenario, setHasScenario] = useState(false);
  const [addedId, setAddedId] = useState("");
  const addReceipt = useRef<HTMLButtonElement>(null), addBill = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(sessionKey);
      if (saved) {
        const value = JSON.parse(saved);
        const scenario = parseScenario(value) ?? parseScenario({ draft: value, applied: false });
        if (scenario) {
          forecast(readScenario(scenario.draft).input);
          setDraft(scenario.draft);
          setApplied(scenario.applied);
          setHasScenario("draft" in value || workspaceJson(scenario.draft) !== workspaceJson(defaults));
          return;
        }
      }
    } catch {}
    setDraft(defaults);
  }, []);

  const result = useMemo(() => {
    if (!draft) return null;
    try {
      const { input, buffer } = readScenario(draft);
      const before = forecast(input);
      return { input, before, suggested: advice(input, buffer, draft.bid, before) };
    } catch {
      return null;
    }
  }, [draft]);

  const scenario = useMemo(() => draft && hasScenario ? { draft, applied } : undefined, [applied, draft, hasScenario]);
  const workspace = useWorkspace({ feature: "saveCash", kind: "cash_scenario", id: "default" }, scenario, (saved: Scenario) => {
    setDraft(saved.draft);
    setApplied(saved.applied);
    setHasScenario(true);
  }, data => {
    const saved = parseScenario(data);
    if (saved) {
      const { input, buffer } = readScenario(saved.draft);
      advice(input, buffer, saved.draft.bid, forecast(input));
    }
    return saved;
  }, { ready: !!draft, writable: !!result, initial });

  useEffect(() => {
    if (scenario && result) {
      try { sessionStorage.setItem(sessionKey, JSON.stringify(scenario)); } catch {}
    }
  }, [scenario, result]);

  useAssistantFacts(useMemo<AssistantFacts | null>(() => result ? ({
    topic: t.forecast,
    items: [
      { key: "lowest_balance", label: t.minimum, value: decimalPaise(result.before.minimumPaise), unit: "INR" },
      { key: "shortfall_week", label: t.shortfallWeek, value: result.before.shortfallWeek ?? t.noShortfall,
        unit: result.before.shortfallWeek ? "count" : "text" },
      { key: "plan_cost", label: t.cost, value: decimalPaise(result.suggested.costPaise), unit: "INR" },
      { key: "net_proceeds", label: t.raised, value: decimalPaise(result.suggested.cashRaisedPaise), unit: "INR" },
      ...(applied ? [{ key: "post_plan_minimum", label: t.after + " · " + t.minimum,
        value: decimalPaise(result.suggested.newMinimumPaise), unit: "INR" as const }] : []),
    ],
  }) : null, [result, applied, t]));

  if (!draft) return <p role="status" lang={lang}>{t.loading}</p>;

  function update(next: Partial<Draft>) {
    setHasScenario(true);
    setApplied(false);
    setDraft(current => current && ({ ...current, ...next }));
  }
  const before = result?.before, plan = result?.suggested;
  const fixedLabel = (label: string) => label === "wages" || label === "rent" ? t[label] : label;

  return <div className="cash compliance" lang={lang}>
    <header className="page-heading"><div>
      <h1>{t.forecast}</h1><span className="chip neutral no-print">{t.demo}</span>
      <PrintMetadata source={t.demo} />
      <p className="muted">{demoBusiness} · {t.start} {displayDate(start, lang)}</p>
    </div><PrintButton /></header>

    {result && before && plan && <>
      <div className="summary" aria-live="polite">
        <div className="tile">{t.opening}<strong>{rupees(result.input.openingPaise)}</strong></div>
        <div className="tile">{t.minimum}<strong>{rupees(before.minimumPaise)}</strong><small>{t.week} {before.minimumWeek} · {displayDate(before.minimumDate, lang)}</small></div>
        <div className="tile">{t.shortfallWeek}<strong>{before.shortfallWeek ? t.week + " " + before.shortfallWeek : t.noShortfall}</strong></div>
        <div className="tile">{t.shortfall}<strong>{rupees(before.shortfallPaise)}</strong></div>
      </div>
      <div className="cash-comparison cash-charts">
        <ForecastChart data={before} comparison={applied ? plan.after : undefined} title={t.before} {...{ t, lang }} />
        {applied && <ForecastChart data={plan.after} comparison={before} title={t.after} {...{ t, lang }} />}
      </div>
      <p className="footnote cash-charts">{t.forecastNote}</p>
      <section className="panel">
        <div className="panel-heading"><h2>{t.suggested}</h2></div>
        <div className="panel-body">
          <p className="footnote">{t.illustrative}</p>
          {plan.plan.length ? <>
            <ul className="cash-list">{plan.plan.map(row => <li key={row.id}>
              <strong>{row.label}</strong> · {t.raised} {rupees(row.netPaise)} · {t.cost} {rupees(row.costPaise)} · {t.arrival} {displayDate(row.arrivalDate, lang)}
            </li>)}</ul>
            <dl className="compliance-results">
              <div><dt>{t.raised}</dt><dd>{rupees(plan.cashRaisedPaise)}</dd></div>
              <div><dt>{t.cost}</dt><dd>{rupees(plan.costPaise)}</dd></div>
              <div><dt>{t.minimum} · {t.after}</dt><dd>{rupees(plan.newMinimumPaise)}</dd></div>
            </dl>
            <button className="primary" type="button" onClick={() => { setHasScenario(true); setApplied(!applied); }}>{applied ? t.undo : t.apply}</button>
          </> : <p>{plan.remainingGapPaise > 0n ? t.noFix : t.noPlan}</p>}
          {plan.remainingGapPaise > 0n && <p className="cash-gap" role="status">{t.gap} · {rupees(plan.remainingGapPaise)}</p>}
          <details>
            <summary>{t.risk} · {plan.lateBefore.length}{plan.plan.length ? " → " + plan.lateAfter.length : ""}</summary>
            <div className="cash-comparison cash-risks">
              <div><h3>{t.before}</h3><PaymentRisks risks={plan.lateBefore} {...{ t, lang }} /></div>
              {plan.plan.length > 0 && <div><h3>{t.after}</h3><PaymentRisks risks={plan.lateAfter} {...{ t, lang }} /></div>}
            </div>
          </details>
          <p role="status" className="sr-only">{applied ? t.after + " · " + t.minimum + " " + rupees(plan.newMinimumPaise) : ""}</p>
        </div>
      </section>
    </>}

    {!result && <p className="print-only">{t.invalid}</p>}
    <section className="panel no-print">
      <div className="panel-heading"><h2>{t.assumptions}</h2></div>
      <div className="panel-body">
        <SaveToAccount {...{ lang, workspace }} />
        {!result && <p className="error-text" role="status">{t.invalid}</p>}
        <div className="compliance-fields">
          <AmountField label={t.opening + " (₹)"} value={draft.opening} onChange={opening => update({ opening })} />
          <AmountField label={t.buffer + " (₹)"} value={draft.buffer} onChange={buffer => update({ buffer })} />
          <label>{t.delay} · {draft.delay}<input type="range" min={0} max={maxDelay} value={draft.delay}
            onChange={e => update({ delay: e.target.valueAsNumber })} /></label>
        </div>
        <details><summary>{t.bid}</summary><p className="footnote">{t.illustrative}</p>
          <BidFields {...{ t }} bid={draft.bid} onChange={bid => update({ bid })} />
        </details>
        {(["receivables", "payables"] as const).map(key => {
          const isPayable = key === "payables";
          const rows = draft[key];
          const add = isPayable ? addBill : addReceipt;
          return <details key={key}>
            <summary>{t[key]} · {rows.length}</summary>
            {rows.length === 0 && <p className="muted">{t.empty}</p>}
            {rows.map((row, index) => {
              const patch = (next: Partial<typeof row>) => update({ [key]: rows.map(item => item.id === row.id ? { ...row, ...next } : item) });
              const payable = isPayable ? result?.input.payables[index] : undefined;
              const legal = payable ? payableDate(payable, start) : null;
              return <fieldset key={row.id} className="cash-row">
                <legend>{row.label || t[key] + " " + (index + 1)}</legend>
                <div className="compliance-fields">
                  <label>{t.name}<input value={row.label} maxLength={100} autoFocus={row.id === addedId}
                    onChange={e => patch({ label: e.target.value })} /></label>
                  <AmountField label={t.amount} value={row.amount} onChange={amount => patch({ amount })} />
                  {(!isPayable || !row.eligible) && <label>{isPayable ? t.due : t.expected}<input type="date" value={row.date}
                    onChange={e => patch({ date: e.target.value })} /></label>}
                  {isPayable && row.eligible && <>
                    <label>{t.acceptance}<input type="date" value={row.accepted} onChange={e => patch({ accepted: e.target.value })} /></label>
                    <label>{t.creditDays}<input inputMode="numeric" maxLength={3} value={row.credit}
                      onChange={e => patch({ credit: e.target.value })} /></label>
                  </>}
                </div>
                {isPayable && <label className="check-field"><input type="checkbox" checked={row.eligible}
                  onChange={e => patch({ eligible: e.target.checked })} />{t.micro}</label>}
                {legal && <p className="footnote">{t.legalDate} · {displayDate(legal, lang)}</p>}
                <button type="button" onClick={() => {
                  update({ [key]: rows.filter(item => item.id !== row.id) });
                  add.current?.focus();
                }}>
                  {t.remove}<span className="sr-only"> · {row.label || index + 1}</span>
                </button>
              </fieldset>;
            })}
            <button type="button" ref={add} onClick={() => {
              const row = emptyRow(crypto.randomUUID());
              setAddedId(row.id);
              update({ [key]: [...rows, row] });
            }}>
              {isPayable ? t.addBill : t.addReceipt}
            </button>
          </details>;
        })}
        <details>
          <summary>{t.fixed}</summary><p className="footnote">{t.fixedNote}</p>
          <div className="compliance-fields">
            {demoForecast.fixed.map((row, i) => <AmountField key={row.id}
              label={fixedLabel(row.label) + " · " + displayDate(row.date, lang) + " (₹)"} value={draft.fixed[i]}
              onChange={amount => update({ fixed: draft.fixed.map((value, j) => i === j ? amount : value) })} />)}
          </div>
        </details>
      </div>
    </section>
    <PrintFooter />
  </div>;
}
