"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SaveToAccount } from "../../components/app/SaveToAccount";
import { PrintButton, PrintFooter, PrintMetadata } from "../../components/app/PrintButton";
import { useAssistantFacts, useWorkbenchLanguage } from "../../lib/assistantContext";
import type { AssistantFact, AssistantFacts } from "../../lib/assistantFacts";
import { readDataSource, saveDataSource, useImportRun } from "../../lib/importer/sessionRun";
import { IMPORT_TEXT } from "../../lib/importText";
import { clients } from "../../lib/mock";
import { decimalPaise, formatMoney } from "../../lib/money";
import { currentSession } from "../../lib/session";
import { VENDOR_TEXT } from "../../lib/vendorText";
import { aggregateVendors, vendorReminder, vendorReplyText, vendorTiers, type Vendor } from "../../lib/vendors";
import styles from "./vendors.module.css";
import { HorizontalBarChart, StackedBarChart, type Tone } from "../../components/app/charts";
import { WORKBENCH } from "../../lib/workbenchText";

const demoVendors = aggregateVendors(clients);
const noVendors: Vendor[] = [];
const tierTone: Record<Vendor["tier"], Tone> = { Reliable: "good", Watch: "watch", "High risk": "risk" };
const tierChips = { Reliable: ["success", "✓"], Watch: ["neutral", "◉"], "High risk": ["warning", "!"] };

export function VendorScorecard() {
  const { lang } = useWorkbenchLanguage();
  const t = VENDOR_TEXT[lang], w = WORKBENCH[lang];
  const source = IMPORT_TEXT[lang];
  const { result, workspace } = useImportRun();
  const demo = currentSession()?.user?.demo === true;
  const [mine, setMine] = useState(false);
  useEffect(() => setMine(readDataSource()), []);
  useEffect(() => {
    if (workspace.restored) { setMine(true); saveDataSource(true); }
  }, [workspace.restored]);
  const usingMine = !demo || (!!result && mine);
  const vendors = usingMine ? result?.toVendors() ?? noVendors : demoVendors;
  const itcAtRisk = vendors.reduce((sum, vendor) => sum + vendor.atRiskPaise, 0);
  const highRisk = vendors.filter(vendor => vendor.tier === "High risk").length;
  const clientsAffected = new Set(vendors.flatMap(vendor => vendor.affectedClients.map(client => client.id))).size;
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("");
  const [limit, setLimit] = useState(25);
  const [open, setOpen] = useState<string | null>(null);
  const [selectedDraft, setDraft] = useState<Vendor | null>(null);
  const draft = selectedDraft && vendors.includes(selectedDraft) ? selectedDraft : null;
  const [copyState, setCopyState] = useState<"copied" | "copyFailed" | null>(null);
  const draftText = useRef<HTMLTextAreaElement>(null);
  const visible = vendors.filter(vendor => (!tier || vendor.tier === tier) &&
    `${vendor.name} ${vendor.gstin}`.toLowerCase().includes(search.trim().toLowerCase()));
  const reminder = draft ? vendorReminder(draft, lang) : "";
  useAssistantFacts(useMemo<AssistantFacts | null>(() => usingMine && !result ? null : ({
    topic: `${VENDOR_TEXT.en.title} (${usingMine ? IMPORT_TEXT.en.uploaded : VENDOR_TEXT.en.demo})`,
    items: [
      { key: "vendors_tracked", label: VENDOR_TEXT.en.tracked, value: vendors.length, unit: "count" },
      { key: "itc_at_risk", label: VENDOR_TEXT.en.atRisk, value: decimalPaise(itcAtRisk), unit: "INR" },
      { key: "high_risk_vendors", label: VENDOR_TEXT.en.highRisk, value: highRisk, unit: "count" },
      { key: "clients_affected", label: VENDOR_TEXT.en.clients, value: clientsAffected, unit: "count" },
      ...vendors.filter(vendor => vendor.atRiskPaise > 0).slice(0, 10).map((vendor, index): AssistantFact => ({
        key: `vendor_${index + 1}_itc_at_risk`, label: `${vendor.name.slice(0, 68)} ITC at risk`,
        value: decimalPaise(vendor.atRiskPaise), unit: "INR",
      })),
    ],
  }), [vendors, itcAtRisk, highRisk, clientsAffected, usingMine, result]));

  async function copyReminder() {
    try {
      await navigator.clipboard.writeText(reminder);
      setCopyState("copied");
    } catch {
      draftText.current?.select();
      setCopyState("copyFailed");
    }
  }

  if (usingMine && !result) return <section className="panel empty" lang={lang}>
    <h1>{t.title}</h1>
    <p>{source.emptyResults}</p>
    <Link className="button-link primary" href="/import">{source.importTitle}</Link>
    <SaveToAccount {...{ lang, workspace }} />
  </section>;

  return <div lang={lang}>
    <section className="page-heading">
      <div><p className="eyebrow no-print">{usingMine ? source.uploaded : t.demo}</p><h1>{t.title}</h1>
        <PrintMetadata source={usingMine ? source.uploaded : t.demo} /><p className="muted">{t.description}</p></div>
      <div className="export-heading-actions no-print">
        {demo && result && <label>{source.dataSource}<select value={mine ? "mine" : "demo"} onChange={event => {
          const next = event.target.value === "mine";
          setMine(next); saveDataSource(next); setOpen(null); setDraft(null); setCopyState(null); setLimit(25);
        }}><option value="demo">{source.demo}</option><option value="mine">{source.mine}</option></select></label>}
        <PrintButton />
      </div>
    </section>
    {(usingMine || !result || workspace.conflict) && <SaveToAccount {...{ lang, workspace }} />}
    <section className="summary" aria-label={t.title}>
      {[[t.tracked, vendors.length], [t.atRisk, formatMoney(itcAtRisk)], [t.highRisk, highRisk], [t.clients, clientsAffected]].map(([label, value], i) =>
        <div className={`tile tile-${i}`} key={label}><span>{label}</span><strong className={i === 1 ? "amount" : undefined}>{value}</strong></div>)}
    </section>
    <div className="charts-grid">
      {itcAtRisk > 0 && <HorizontalBarChart lang={lang} title={w.chartTopRisk} unit={w.unitRupees} data={[...vendors].filter(vendor => vendor.atRiskPaise > 0)
        .sort((a, b) => b.atRiskPaise - a.atRiskPaise).slice(0, 6).map((vendor, i) => ({ label: vendor.name, value: Math.round(vendor.atRiskPaise / 100), highlight: i === 0 }))} />}
      <StackedBarChart lang={lang} title={w.chartTiers} unit={w.unitSuppliers} data={vendorTiers.map(value => ({ label: t[value], value: vendors.filter(vendor => vendor.tier === value).length, tone: tierTone[value] }))} />
    </div>
    {draft && <section className={`panel exceptions no-print ${styles.draft}`} aria-labelledby="vendor-draft">
      <h2 id="vendor-draft">{t.draft} · {draft.name}</h2><p>{t.draftOnly}</p>
      <textarea ref={draftText} aria-labelledby="vendor-draft" readOnly rows={6} value={reminder} />
      <button type="button" onClick={() => void copyReminder()}>{t.copy}</button>
      <p role="status">{copyState && t[copyState]}</p>
    </section>}
    <section className="panel" aria-labelledby="vendor-ranking">
      <div className="panel-heading"><h2 id="vendor-ranking">{t.ranking}</h2></div>
      <div className="toolbar">
        <div className="search"><label htmlFor="vendor-search">{t.search}</label><input id="vendor-search" type="search" value={search} onChange={e => { setSearch(e.target.value); setLimit(25); }} /></div>
        <div><label htmlFor="vendor-tier">{t.tier}</label><select id="vendor-tier" value={tier} onChange={e => { setTier(e.target.value); setLimit(25); }}>
          <option value="">{t.all}</option>{vendorTiers.map(value => <option key={value} value={value}>{t[value]}</option>)}
        </select></div>
      </div>
      {visible.length ? <div className={`table-region ${styles.table}`} role="region" aria-labelledby="vendor-ranking" tabIndex={0}>
        <table><caption className="sr-only">{t.ranking}</caption><thead><tr>
          <th scope="col">{t.vendor}</th><th scope="col">{t.invoices}</th><th scope="col">{t.taxable}</th><th scope="col">{t.tax}</th>
          <th scope="col" aria-sort="descending">{t.atRisk}</th><th scope="col">{t.score}</th><th scope="col" className="no-print">{t.actions}</th>
        </tr></thead><tbody>{visible.slice(0, limit).map(vendor => {
          const [chip, icon] = tierChips[vendor.tier];
          const expanded = open === vendor.gstin;
          const detailId = `vendor-${vendor.gstin}`;
          return <Fragment key={vendor.gstin}>
            <tr>
              <th scope="row"><strong>{vendor.name}</strong><small className="mono">{vendor.gstin}</small></th>
              <td>{vendor.invoiceCount}{(Object.keys(vendor.counts) as (keyof Vendor["counts"])[]).map(status =>
                <small key={status}>{t[status]} · {vendor.counts[status]}</small>)}</td>
              <td className="money">{formatMoney(vendor.taxablePaise)}</td><td className="money">{formatMoney(vendor.taxPaise)}</td>
              <td className="money"><strong>{formatMoney(vendor.atRiskPaise)}</strong></td>
              <td><span className={`chip ${chip}`}><span aria-hidden="true">{icon} </span>{t[vendor.tier]}</span>
                <div className={styles.score}><meter min={0} max={100} value={vendor.score} aria-label={t.score} /> <span aria-hidden="true">{vendor.score}/100</span></div>
              </td>
              <td className="no-print">{vendor.affectedClients.length > 0 && <div className={styles.actions}>
                <button type="button" aria-expanded={expanded} aria-controls={detailId} aria-label={`${t.details} · ${vendor.name}`} onClick={() => setOpen(expanded ? null : vendor.gstin)}>
                  <span aria-hidden="true">{expanded ? "▾" : "▸"} </span>{t.clients} ({vendor.affectedClients.length})
                </button>
                <button type="button" aria-label={`${t.chase} · ${vendor.name}`} onClick={() => { setDraft(vendor); setCopyState(null); requestAnimationFrame(() => draftText.current?.focus()); }}>{t.chase}</button>
              </div>}</td>
            </tr>
            {vendor.affectedClients.length > 0 && <tr hidden={!expanded} id={detailId}><td colSpan={7} className={styles.details}>
              {expanded && <><h3>{t.details}</h3><ul>{vendor.affectedClients.map(client => <li key={client.id}>
                {usingMine ? <span>{client.name}</span> : <Link className="client-link" href={`/clients/${client.id}`}>{client.name}</Link>}
                <ul>{client.invoices.map(invoice => <li key={invoice.id}>
                  <span className="mono">{invoice.register.invoiceNumber}</span> · {t[invoice.status]} · {formatMoney(invoice.register.taxPaise)}
                  {invoice.supplierReply && <small>{vendorReplyText(invoice.supplierReply, lang)}</small>}
                </li>)}</ul>
              </li>)}</ul></>}
            </td></tr>}
          </Fragment>;
        })}</tbody></table>
        {visible.length > limit && <div className="table-more"><button type="button" onClick={() => setLimit(limit + 25)}>{t.more} ({Math.min(25, visible.length - limit)})</button></div>}
      </div> : <p className="empty" role="status">{t.none}</p>}
    </section>
    <p className="footnote">{t.formula}</p>
    <PrintFooter />
  </div>;
}
