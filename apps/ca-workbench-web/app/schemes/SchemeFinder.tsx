"use client";

import { useEffect, useState } from "react";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { fillCompliance } from "../../lib/complianceText";
import { clients } from "../../lib/mock";
import { clientToForm } from "../../lib/schemeClient";
import { profileOptions, readSaved, toProfile, writeSaved, type SchemeForm } from "../../lib/schemeProfile";
import { matchSchemes, missingFields } from "../../lib/schemes/match";
import type { Rule, SchemeMatch, Tri } from "../../lib/schemes/types";
import { isDemoSession } from "../../lib/session";
import { SCHEMES, SCHEME_STATES } from "../../lib/schemesText";
import { displayDate } from "../compliance/presentation";

const languageIndex = { en: 0, hi: 1, kn: 2 } as const;
const verdicts = ["likely", "check", "unlikely"] as const;
const verdictColors = { likely: "success", check: "warning", unlikely: "neutral" };

const fieldOrder = ["entity", "sector", "specifiedProfession", "state", "annualTurnover", "employees", "yearsInBusiness", "udyamRegistered",
  "gstScheme", "ownerWoman", "ownerScSt", "ownerAge", "needsLoan"] as const satisfies (keyof SchemeForm)[];
const selects = {
  entity: profileOptions.entity, sector: profileOptions.sector, gstScheme: profileOptions.gstScheme,
  specifiedProfession: profileOptions.yesNo, udyamRegistered: profileOptions.yesNo, ownerWoman: profileOptions.yesNo, ownerScSt: profileOptions.yesNo,
  needsLoan: profileOptions.yesNo,
};
const numberFields = {
  annualTurnover: ["annualTurnoverPaise", "decimal", "turnoverError"],
  employees: ["employees", "numeric", "wholeNumberError"],
  yearsInBusiness: ["yearsInBusiness", "decimal", "numberError"],
  ownerAge: ["ownerAge", "numeric", "wholeNumberError"],
} as const;

export function SchemeFinder() {
  const { lang } = useWorkbenchLanguage();
  const t = SCHEMES[lang];
  const translate = (text: Tri) => text[languageIndex[lang]];
  const [form, setForm] = useState<SchemeForm>({});
  const [clientId, setClientId] = useState("");
  const [filled, setFilled] = useState<(keyof SchemeForm)[]>([]);
  useEffect(() => { setForm(readSaved()); }, []);

  function update(field: keyof SchemeForm, value: string) {
    const next = { ...form, [field]: value };
    setFilled(fields => fields.filter(key => key !== field));
    setForm(next);
    writeSaved(next);
  }

  function pickClient(id: string) {
    const client = clients.find(record => record.id === id);
    setClientId(id);
    if (!client) {
      setFilled([]);
      return;
    }
    const prefill = clientToForm(client);
    const next = { ...form };
    for (const field of filled) delete next[field];
    Object.assign(next, prefill.form);
    setFilled(prefill.filled);
    setForm(next);
    writeSaved(next);
  }

  const profile = toProfile(form);
  const matches = matchSchemes(profile);
  const groups = {
    likely: matches.filter(match => match.verdict === "likely"),
    check: matches.filter(match => match.verdict === "check"),
    unlikely: matches.filter(match => match.verdict === "unlikely"),
  };
  const missing = missingFields(profile).slice(0, 3).map(field =>
    t[field === "stateCode" ? "state" : field === "annualTurnoverPaise" ? "annualTurnover" : field]);

  function card({ scheme, verdict, passed, unknown, failed }: SchemeMatch) {
    const name = translate(scheme.name);
    const date = scheme.verified && scheme.lastVerified ? displayDate(scheme.lastVerified, lang) : null;
    const reasons: [string, Rule[]][] = [[t.why, passed], [t.whatToCheck, unknown], [t.whyUnlikely, failed]];
    return <article className="panel scheme-card" key={scheme.id}>
      <div className="panel-heading"><h4>{name}</h4><span className="chip neutral">{t[scheme.kind]}</span></div>
      <div className="panel-body">
        <div className="scheme-badges">
          <span className={`chip ${verdictColors[verdict]}`}>{t[verdict]}</span>
          <span className={`chip ${date ? "neutral" : "warning"}`}>
            {date ? fillCompliance(t.lastVerified, { date }) : t.unverified}
          </span>
        </div>
        <p>{translate(scheme.summary)}</p>
        {reasons.map(([heading, rules]) => rules.length > 0 && <div key={heading}>
          <h5>{heading}</h5>
          <ul>{rules.map(rule => <li key={rule.label[0]}>{translate(rule.label)}</li>)}</ul>
        </div>)}
        <h5>{t.steps}</h5>
        <ol>{scheme.steps.map(step => <li key={step[0]}>{translate(step)}</li>)}</ol>
        <a className="button-link primary" href={scheme.portalUrl} target="_blank" rel="noopener noreferrer">
          {t.portal}<span className="sr-only"> · {name}</span>
        </a>
        {scheme.videos.length > 0 && <>
          <h5>{t.videos}</h5>
          <ul>{scheme.videos.map(video => <li key={video.url}>
            <a href={video.url} hrefLang={video.lang} lang={video.lang} target="_blank" rel="noopener noreferrer">{video.title}</a>
            {" "}<span className="chip neutral">{t[video.lang]}</span>
          </li>)}</ul>
        </>}
      </div>
    </article>;
  }

  return <div className="compliance scheme-finder" lang={lang}>
    <header className="page-heading"><h1>{t.heading}</h1></header>
    <p className="scheme-disclaimer">{t.disclaimer}</p>
    <div className="scheme-layout">
      <form className="panel" aria-labelledby="scheme-profile-heading" onSubmit={event => event.preventDefault()}>
        <div className="panel-heading"><h2 id="scheme-profile-heading">{t.profile}</h2></div>
        <div className="panel-body compliance-fields">
          {isDemoSession() && <div>
            <label htmlFor="scheme-client">{t.pickClient}</label>
            <select className="scheme-client-select" id="scheme-client" value={clientId}
              aria-describedby="scheme-client-hint" onChange={event => pickClient(event.target.value)}>
              <option value="">{t.enterManually}</option>
              {clients.map(client => <option key={client.id} value={client.id}>{client.businessName}</option>)}
            </select>
            <p className="footnote" id="scheme-client-hint">{t.clientHint}</p>
          </div>}
          {fieldOrder.map(field => {
            const value = form[field] ?? "";
            if (field === "state" || field in selects) {
              const options = field === "state"
                ? SCHEME_STATES.map(([, names]) => ({ value: names[0], label: translate(names) }))
                : selects[field as keyof typeof selects].map(option => ({ value: option, label: t[option] }));
              return <label key={field}>{t[field]}
                {filled.includes(field) && <span className="chip neutral scheme-client-tag">{t.fromClientRecord}</span>}
                <select value={value} onChange={event => update(field, event.target.value)}>
                  <option value="">{t.notSure}</option>
                  {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>;
            }
            const [profileField, inputMode, error] = numberFields[field as keyof typeof numberFields];
            const id = `scheme-${field}`;
            const invalid = value.trim() !== "" && profile[profileField] === undefined;
            return <div key={field}>
              <label htmlFor={id}>{t[field]}</label>
              <div className="scheme-number">
                <input id={id} inputMode={inputMode} value={value} placeholder={t.notSure}
                  aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                  onChange={event => update(field, event.target.value)} />
                <button type="button" onClick={() => update(field, "")}>
                  {t.notSure}<span className="sr-only"> · {t[field]}</span>
                </button>
              </div>
              {invalid && <p className="footnote error-text" id={`${id}-error`}>{t[error]}</p>}
            </div>;
          })}
        </div>
      </form>

      <section aria-labelledby="scheme-results-heading">
        <h2 id="scheme-results-heading">{t.results}</h2>
        <p className="muted" aria-live="polite" aria-atomic="true">
          {fillCompliance(t.resultsCount, { likely: groups.likely.length, check: groups.check.length, unlikely: groups.unlikely.length })}
        </p>
        {missing.length > 0 && <div className="scheme-missing">
          <strong>{t.sharpen}</strong>
          <ul>{missing.map(label => <li key={label}>{label}</li>)}</ul>
        </div>}
        {verdicts.map(verdict => {
          const entries = groups[verdict];
          if (!entries.length) return null;
          const title = `${t[verdict]} · ${entries.length}`;
          return verdict === "unlikely" ? <details key={verdict} className="scheme-group">
            <summary><h3>{title}</h3></summary>
            {entries.map(card)}
          </details> : <section key={verdict} className="scheme-group">
            <h3>{title}</h3>
            {entries.map(card)}
          </section>;
        })}
      </section>
    </div>
  </div>;
}
