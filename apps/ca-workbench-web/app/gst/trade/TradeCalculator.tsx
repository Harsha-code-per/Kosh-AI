"use client";

import { useState } from "react";
import { useWorkbenchLanguage } from "../../../lib/assistantContext";
import { calculateImport, lutRefund, paidIgstRefund, parseRate, parseRupees } from "../../../lib/gst/trade";
import { decimalPaise } from "../../../lib/money";
import { TRADE } from "../../../lib/tradeText";

const initial = {
  av: "", bcdRate: "", swsRate: "10", other: "0", rate: "",
  zero: "", adjusted: "", net: "", balance: "", value: "", exportRate: "",
};

function row(label: string, amount: bigint) {
  const [whole, fraction] = decimalPaise(amount).split(".");
  return <div><dt>{label}</dt><dd>₹{BigInt(whole).toLocaleString("en-IN")}.{fraction}</dd></div>;
}

export function TradeCalculator() {
  const { lang } = useWorkbenchLanguage();
  const t = TRADE[lang];
  const [values, setValues] = useState(initial);
  const [edited, setEdited] = useState<Partial<Record<keyof typeof initial, boolean>>>({});
  const [blocked, setBlocked] = useState(false);
  const [paid, setPaid] = useState(false);
  const [notified, setNotified] = useState(false);
  const [exportDuty, setExportDuty] = useState(false);

  function field(key: keyof typeof initial) {
    return <label>{t[key === "exportRate" ? "rate" : key]}
      <input inputMode="decimal" required={key !== "balance"} value={values[key]} onChange={event => {
        setEdited({ ...edited, [key]: true });
        setValues({ ...values, [key]: event.target.value });
      }} />
    </label>;
  }

  function results(keys: (keyof typeof initial)[], render: () => React.ReactNode) {
    try {
      for (const key of keys) {
        if (!values[key] && !edited[key]) continue;
        if (key === "rate" || key === "exportRate" || key === "bcdRate" || key === "swsRate") {
          parseRate(values[key]);
        } else {
          parseRupees(values[key]);
        }
      }
      if (keys.some(key => !values[key])) return null;
      return render();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return <p role="alert">{t.invalid}</p>;
    }
  }

  function importResult() {
    const result = calculateImport({
      assessableValue: parseRupees(values.av), bcdRate: values.bcdRate, swsRate: values.swsRate,
      otherDuty: parseRupees(values.other), igstRate: values.rate, creditNotAllowed: blocked,
    });
    return <dl>
      {row(t.bcd, result.bcd)}
      {row(t.sws, result.sws)}
      {row(t.igst, result.igst)}
      {row(t.customsTotal, result.customsTotal)}
      {row(blocked ? t.noCredit : t.credit, result.credit)}
      {row(t.landedCost, result.landedCost)}
    </dl>;
  }

  function exportResult() {
    if (paid) return <dl>{row(t.paidRefund, paidIgstRefund(parseRupees(values.value), values.exportRate, notified))}</dl>;
    const zero = parseRupees(values.zero);
    const adjusted = parseRupees(values.adjusted);
    if (!adjusted || zero > adjusted) return <p role="alert">{t.turnoverError}</p>;
    return <dl>{row(t.refund, lutRefund(zero, adjusted, parseRupees(values.net),
      values.balance ? parseRupees(values.balance) : undefined))}</dl>;
  }

  return <div className="compliance trade" lang={lang}>
    <header className="page-heading"><h1>{t.heading}</h1></header>
    <p className="trade-notice">{t.disclaimer}</p>
    <div className="trade-layout">
      <form className="panel" aria-labelledby="trade-import" onSubmit={event => event.preventDefault()}>
        <div className="panel-heading"><h2 id="trade-import">{t.imports}</h2></div>
        <div className="panel-body compliance-fields">
          {field("av")}{field("bcdRate")}{field("swsRate")}{field("other")}
          <p className="footnote">{t.otherHint}</p>
          {field("rate")}
          <label className="check-field"><input type="checkbox" checked={blocked}
            onChange={event => setBlocked(event.target.checked)} />{t.blocked}</label>
          <div aria-live="polite">{results(["av", "bcdRate", "swsRate", "other", "rate"], importResult)}</div>
        </div>
      </form>
      <form className="panel" aria-labelledby="trade-export" onSubmit={event => event.preventDefault()}>
        <div className="panel-heading"><h2 id="trade-export">{t.exports}</h2></div>
        <div className="panel-body compliance-fields">
          <label className="check-field"><input type="checkbox" checked={exportDuty}
            onChange={event => setExportDuty(event.target.checked)} />{t.exportDuty}</label>
          {exportDuty ? <p role="alert">{t.noRefund}</p> : <>
            <label>{t.route}
              <select value={paid ? "paid" : "lut"} onChange={event => setPaid(event.target.value === "paid")}>
                <option value="lut">{t.lut}</option>
                <option value="paid">{t.paid}</option>
              </select>
            </label>
            {paid ? <>
              <label className="check-field"><input type="checkbox" checked={notified}
                onChange={event => setNotified(event.target.checked)} />{t.notified}</label>
              {!notified && <>{field("value")}{field("exportRate")}</>}
            </> : <>{field("zero")}{field("adjusted")}{field("net")}{field("balance")}</>}
            <div aria-live="polite">{paid && notified ? <p role="alert">{t.unavailable}</p>
              : results(paid ? ["value", "exportRate"] : ["zero", "adjusted", "net"], exportResult)}</div>
          </>}
        </div>
      </form>
    </div>
    <aside className="panel">
      <div className="panel-heading"><h2>{t.notes}</h2></div>
      <div className="panel-body">
        <p>{t.deadline}</p>
        <p>{t.schemes}</p>
        <a href="https://www.gst.gov.in/">{t.gst}</a>
        <a href="https://www.icegate.gov.in/">{t.icegate}</a>
        <a href="https://www.cbic.gov.in/">{t.cbic}</a>
      </div>
    </aside>
  </div>;
}
