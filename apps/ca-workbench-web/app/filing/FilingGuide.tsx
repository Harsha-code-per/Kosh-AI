"use client";

import { useRef, useState } from "react";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { guides } from "../../lib/filing/guides";
import type { FilingInput, Guide, Step, Tri } from "../../lib/filing/types";
import * as values from "../../lib/filing/values";
import { ReturnsView } from "../../components/ReturnsView";
import { WORKED_EXAMPLE } from "../../lib/gst/returns";
import { FILING, type FilingText } from "../../lib/filingText";

type Field = keyof FilingInput;
const heads = ["Igst", "Cgst", "Sgst"] as const;
const rate = "compositionRatePercent";

function fieldsFor(id: Guide["id"], scheme: string): Field[] {
  const fields: Field[] = [];
  if (id === "itr4") {
    if (scheme !== "44ADA") fields.push("turnoverDigitalPaise", "turnoverCashPaise");
    if (scheme !== "44AD") fields.push("professionReceiptsPaise");
    fields.push("bankInterestPaise", "otherIncomePaise");
  }
  if (id === "itr1") fields.push("bankInterestPaise");
  if (id === "cmp08" || id === "gstr4") fields.push("compositionTurnoverPaise", rate);
  if (id === "gstr3b") {
    fields.push("taxableOutwardPaise");
    for (const head of heads) fields.push(`output${head}Paise`);
    for (const head of heads) fields.push(`itc${head}Paise`);
  }
  return fields;
}

function fieldLabel(field: Field, t: FilingText) {
  const head = heads.find(h => field.endsWith(h + "Paise"));
  if (head) return (field.startsWith("itc") ? t.itc : t.output) + " · " + head.toUpperCase();
  return t[field as keyof FilingText];
}

function calculate(step: Step, input: FilingInput) {
  if (!step.value) return [];
  const key = step.value;
  if (key === "gstr3bTax" || key === "outputTax" || key === "eligibleCredit") {
    return heads.map(head => values[key](input, head));
  }
  return [values[key](input)];
}

function CopyAmount({ label, amount, t }: { label: string; amount: string; t: FilingText }) {
  const ref = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(amount);
      setStatus(t.copied);
    } catch {
      ref.current?.focus();
      ref.current?.select();
      setStatus(t.manual);
    }
  }
  return <div className="filing-copy">
    <label>{label} (₹)<input ref={ref} readOnly value={amount} onFocus={event => event.target.select()} /></label>
    <button type="button" onClick={copy} aria-label={t.copy + " · " + label}>{t.copy}</button>
    <span aria-live="polite">{status}</span>
  </div>;
}

function Walkthrough({ guide, t, tr }: { guide: Guide; t: FilingText; tr: (text: Tri) => string }) {
  const [raw, setRaw] = useState<Partial<Record<Field, string>>>({});
  const [scheme, setScheme] = useState("44AD");
  const fields = fieldsFor(guide.id, scheme);
  const input: FilingInput = {};
  const invalid = new Set<Field>();
  for (const field of fields) {
    const text = raw[field]?.trim();
    if (!text) continue;
    if (!/^\d+(?:\.\d{1,2})?$/.test(text) || (field === rate && Number(text) > 100)) {
      invalid.add(field);
      continue;
    }
    if (field === rate) input[field] = Number(text);
    else {
      const [whole, fraction = ""] = text.split(".");
      input[field] = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
    }
  }
  const incomplete = fields.some(field => input[field] == null);
  return <>
    <section className="panel">
      <div className="panel-heading"><h2>{t.ready}</h2></div>
      <div className="panel-body">
        <p>{tr(guide.whoCanUse)}</p>
        <ul>{guide.prerequisites.map(item => <li key={item[0]}>{tr(item)}</li>)}</ul>
        <a href={guide.portalUrl} target="_blank" rel="noopener noreferrer">{t.official}</a>
        {guide.videos.length > 0 && <><h3>{t.videos}</h3><ul>{guide.videos.map(video =>
          <li key={video.url}><a lang={video.lang} href={video.url} target="_blank" rel="noopener noreferrer">{video.title}</a></li>)}</ul></>}
      </div>
    </section>
    {fields.length > 0 && <section className="panel">
      <div className="panel-heading"><h2>{t.numbers}{guide.id === "cmp08" ? " · " + t.quarter : guide.id === "gstr4" ? " · " + t.year : ""}</h2></div>
      <div className="panel-body">
        <p>{t.note}</p>
        {guide.id === "itr4" && <label>{t.scheme}
          <select value={scheme} onChange={event => setScheme(event.target.value)}>
            <option>44AD</option><option>44ADA</option><option value="both">{t.both}</option>
          </select>
        </label>}
        <div className="filing-fields">{fields.map(field =>
          <label key={field}>{fieldLabel(field, t)}{field !== rate && " (₹)"}
            <input inputMode="decimal" value={raw[field] ?? ""} aria-invalid={invalid.has(field)}
              onChange={event => setRaw({ ...raw, [field]: event.target.value })} />
            {invalid.has(field) && <small>{t.invalid}</small>}
          </label>)}</div>
      </div>
    </section>}
    <section className="panel">
      <div className="panel-heading"><h2>{t.steps}</h2></div>
      <ol>{guide.steps.map((step, index) => {
        const results = step.value === "grossTotalIncome" && incomplete ? [] : calculate(step, input);
        const first = results.find(Boolean);
        return <li key={index}>
          <p className="filing-path">{tr(step.portalPath)}</p>
          <h3 lang="en">{step.fieldLabel}</h3>
          <p>{tr(step.explain)}</p>
          {step.mistake && <p className="filing-warning"><strong>{t.avoid}</strong> · {tr(step.mistake)}</p>}
          {results.map(value => value && <CopyAmount key={value.label[0] + value.copyText + t.copy}
            label={tr(value.label)} amount={value.copyText} t={t} />)}
          {first && <p>{tr(first.basis)}</p>}
        </li>;
      })}</ol>
    </section>
  </>;
}

// GST is the product; Income Tax walkthroughs stay in the code but are off unless this is set (mentor review: keep GST and Income Tax apart).
const INCOME_TAX = process.env.NEXT_PUBLIC_INCOME_TAX_GUIDES === "1";

export function FilingGuide() {
  const { lang } = useWorkbenchLanguage();
  const t = FILING[lang];
  const tr = (text: Tri) => text[{ en: 0, hi: 1, kn: 2 }[lang]];
  const [id, setId] = useState<Guide["id"]>(INCOME_TAX ? "itr4" : "gstr3b");
  const guide = guides.find(item => item.id === id)!;
  return <div className="filing" lang={lang}>
    <div className="page-heading"><h1>{t.title}</h1></div>
    <div className="filing-fields">
      {INCOME_TAX && <label>{t.portal}<select value={guide.portal} onChange={event => setId(event.target.value === "gst" ? "gstr3b" : "itr4")}>
        <option value="incometax">{t.incometax}</option><option value="gst">{t.gst}</option>
      </select></label>}
      <label>{t.guide}<select value={id} onChange={event => setId(event.target.value as Guide["id"])}>
        {guides.filter(item => item.portal === guide.portal).map(item =>
          <option key={item.id} value={item.id}>{tr(item.title)}</option>)}
      </select></label>
    </div>
    <div className="filing-meta"><strong>{guide.appliesTo}</strong>
      {!guide.verified && <strong className="filing-badge">{t.pending}</strong>}
    </div>
    <p>{t.disclaimer}</p>
    {id === "gstr3b" && <section className="panel" aria-labelledby="example-title" lang="en">
      <h2 id="example-title">Worked example: Cholan → owner → Harshavardhan</h2>
      <p>The owner buys goods from Cholan for ₹10,000 + ₹1,800 GST and sells them to Harshavardhan for ₹15,000 + ₹2,700 GST, all in Karnataka. The owner collected ₹2,700 and already paid ₹1,800 to Cholan, so ₹900 goes to the government: ₹450 CGST and ₹450 SGST.</p>
      <ReturnsView returns={WORKED_EXAMPLE} />
    </section>}
    <Walkthrough key={id} guide={guide} t={t} tr={tr} />
  </div>;
}
