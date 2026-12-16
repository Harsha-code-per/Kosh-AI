"use client";
import { ReceivedBills } from "./ReceivedBills";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { clients } from "../lib/mock";
import { formatMoney } from "../lib/money";
import { currentSession } from "../lib/session";
import { makeReplyLink } from "../lib/supplierReply";
import { DEMO_DAY } from "../lib/month";
import { LANGS, LISTEN, OWNER, ownerCards, ownerStep, ownerTax, ownerTitle, type Lang } from "../lib/ownerText";
import { OWNER_APPROVAL } from "../lib/ownerApproval";
import { useAssistantFacts, useWorkbenchLanguage } from "../lib/assistantContext";
import { ownerFacts } from "../lib/assistantFacts";
import { bestVoice, noVoiceFor, speechLanguage, speechUtterance } from "../lib/speech";
import { WORKBENCH } from "../lib/workbenchText";
import { ownerGstAlerts } from "../lib/compliance/ruleAlerts";
import { billSummary } from "../lib/ownerBills";
import type { ReceivedBill } from "./ReceivedBills";
import { ViewState } from "./app/ViewState";
import "./owner/owner-home.css";

/** The shop owner's page: big type, one idea per card, three languages, spoken aloud on request. The tax is shown as a sum they can follow, not a chart to decode. */
export function OwnerView() {
  const { lang, setLang } = useWorkbenchLanguage();
  return <ViewState lang={lang}><OwnerWorkspace lang={lang} setLang={setLang} /></ViewState>;
}

function OwnerWorkspace({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  if (currentSession()?.user?.demo === true) return <OwnerContent lang={lang} setLang={setLang} />;
  const t = WORKBENCH[lang], [bills, setBills] = useState<ReceivedBill[]>([]);
  const summary = bills.length ? billSummary(bills, lang) : [];
  function readAloud() {
    window.speechSynthesis.cancel();
    const u = speechUtterance(summary.join(" "), speechLanguage(lang)), voice = bestVoice(window.speechSynthesis.getVoices(), lang);
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  }
  return <section className="owner" lang={lang}>
    <h1>{ownerTitle(lang)}</h1>
    <div className="owner-card">
      {summary.length ? <>{summary.map(line => <p key={line}>{line}</p>)}
        {typeof window !== "undefined" && "speechSynthesis" in window ? <button type="button" onClick={readAloud}>{LISTEN[lang][0]}</button> : null}</>
        : <p>{t.emptyOwner}</p>}
      <p className="owner-wa-note">{t.waNote}</p>
      <nav className="owner-workspace-links" aria-label={ownerTitle(lang)}>
        <Link className="button-link primary" href="/tally/approvals">{t.approvals}</Link>
        <Link className="button-link" href="/owner/approve">{OWNER_APPROVAL[lang].openApprove}</Link>
        <Link className="button-link" href="/compliance/calendar">{t.deadlines}</Link>
        <Link className="button-link" href="/compliance/notices">{t.notices}</Link>
      </nav>
    </div>
    <ReceivedBills title="Your bills" onLoad={setBills} />
  </section>;
}

function OwnerContent({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  const t = WORKBENCH[lang], utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [today] = useState(() => new Date(`${DEMO_DAY}T00:00:00`)), [reminded, setReminded] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false), [speaking, setSpeaking] = useState("");
  const [failed, setFailed] = useState<{ id: string; text: string } | null>(null), [noVoice, setNoVoice] = useState(false);
  useEffect(() => { setCanSpeak("speechSynthesis" in window); return () => { utterance.current = null; if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }; }, []);
  const c = clients[Math.min(1, clients.length - 1)];      // shortcut: the demo owner owns one sample business; a real owner's comes from their tenant (#86)
  useAssistantFacts(useMemo(() => ownerFacts(c, today), [c, today]));
  function stop() { utterance.current = null; window.speechSynthesis?.cancel(); setSpeaking(""); setFailed(null); setNoVoice(false); }
  function listen(id: string, text: string) {
    const wasSpeaking = speaking === id; stop(); if (wasSpeaking) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (noVoiceFor(voices, lang)) { setNoVoice(true); return; }
      const u = speechUtterance(text, speechLanguage(lang)), voice = bestVoice(voices, lang); if (voice) u.voice = voice; utterance.current = u;
      u.onend = () => { if (utterance.current === u) setSpeaking(""); };
      u.onerror = () => { if (utterance.current === u) { setSpeaking(""); setFailed({ id, text }); } };
      setSpeaking(id); window.speechSynthesis.speak(u);
    } catch { setSpeaking(""); setFailed({ id, text }); }
  }
  const cards = ownerCards(c, lang, today), o = OWNER[lang], approveText = OWNER_APPROVAL[lang];
  const card = (id: string) => cards.find(k => k.id === id), tax = ownerTax(c), step = ownerStep(c);
  const listenButton = (id: string, text: string) => canSpeak && <button type="button" className="owner-listen" aria-pressed={speaking === id} onClick={() => listen(id, text)}>{LISTEN[lang][speaking === id ? 1 : 0]}</button>;
  const [replyPath, setReplyPath] = useState<string | null>(null);
  async function remind() {
    setReminded(true);
    // a real signed link for the first missing bill, so the demo can open the supplier's page; no message is sent
    const bill = c.invoices.find(i => i.status === "MISSING_2B"), session = currentSession()?.token;
    if (bill && session) setReplyPath(await makeReplyLink(session, { supplier_gstin: bill.vendorGstin, invoice_no: bill.register.invoiceNumber.replace(/[^A-Za-z0-9/-]/g, "-").slice(0, 64),
      invoice_date: bill.date.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"), taxable: (bill.register.taxablePaise / 100).toFixed(2), tax: (bill.register.taxPaise / 100).toFixed(2), period: "102026", buyer_name: c.businessName }));
  }
  const suppliers = Object.entries(c.invoices.filter(i => i.status === "MISSING_2B").reduce<Record<string, number>>((all, i) => ({ ...all, [i.vendor]: (all[i.vendor] ?? 0) + i.register.taxPaise }), {}));
  const pay = `${card("pay")!.text}. ${tax.waiting ? o.waiting(formatMoney(tax.waiting)) : ""}`;
  const bar = (paise: number) => `${paise / Math.max(1, tax.sales) * 100}%`;
  const alerts = ownerGstAlerts(c, lang);
  return <section className="owner" lang={lang}>
    <p className="eyebrow">{t.ownerEyebrow}</p>
    <h1>{ownerTitle(lang)}</h1>
    <p className="owner-business">{c.businessName}</p>
    <div className="owner-pick"><div role="group" aria-label={t.language}>{LANGS.map(l => <button key={l.code} type="button" aria-pressed={lang === l.code} onClick={() => { stop(); setLang(l.code); }}>{l.label}</button>)}</div></div>

    <div className="owner-card owner-pay">
      <p>{card("due")!.text}</p>
      <dl className="owner-sum">
        <div><dt>{o.sales}</dt><dd>{formatMoney(tax.sales)}</dd><span className="owner-bar"><i style={{ width: "100%" }} /></span></div>
        <div className="minus"><dt>{o.credit}</dt><dd>− {formatMoney(tax.credit)}</dd><span className="owner-bar"><i style={{ width: bar(tax.credit) }} /></span></div>
        <div className="total"><dt>{o.toPay}</dt><dd>{formatMoney(tax.toPay)}</dd><span className="owner-bar"><i style={{ width: bar(tax.toPay) }}>{tax.waiting > 0 && <b style={{ width: `${tax.waiting / tax.toPay * 100}%` }} />}</i></span></div>
      </dl>
      {tax.waiting > 0 && <p className="owner-waiting"><span className="hatch" aria-hidden="true" />{o.waiting(formatMoney(tax.waiting))}</p>}
      {listenButton("pay", `${card("due")!.text} ${pay}`)}
    </div>

    <div className="owner-card">
      <h2>{o.stepsTitle}</h2>
      <ol className="owner-steps">{o.steps.map((label, i) => <li key={label} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>{i < step ? "✓ " : ""}{label}</li>)}</ol>
    </div>

    <ul className="owner-cards">{cards.filter(k => !["due", "pay", "safe"].includes(k.id)).map(k => <li key={k.id} className={k.act ? "owner-card act" : "owner-card"}>
      <p>{k.text}</p>
      {k.id === "bills" && <Link className="button-link primary owner-do" href="/owner/approve" onClick={() => stop()}>{approveText.openApprove}</Link>}
      {k.id === "missing" && <><h3>{o.suppliersTitle}</h3><ul className="owner-suppliers">{suppliers.map(([name, paise]) => <li key={name}><span>{name}</span><b>{formatMoney(paise)}</b></li>)}</ul>
        {reminded ? <p className="owner-done" role="status">✓ {o.reminded}{replyPath && <> <a href={replyPath} target="_blank" rel="noreferrer">{o.supplierSees}</a></>}</p> : <button type="button" className="primary owner-do" onClick={remind}>{o.remind}</button>}</>}
      {listenButton(k.id, k.text)}
    </li>)}</ul>
    {!card("bills") && <div className="owner-card act"><p>{approveText.openApproveHint}</p><Link className="button-link primary owner-do" href="/owner/approve" onClick={() => stop()}>{approveText.openApprove}</Link></div>}
    <p className="footnote">{card("safe")!.text}</p>
    {failed && <div className="panel empty" role="alert"><p>{t.speechError}</p><button type="button" onClick={() => listen(failed.id, failed.text)}>{t.retry}</button></div>}
    {(!canSpeak || noVoice) && <p className="footnote" role="status">{t.speechUnavailable}</p>}
    <p className="footnote">{t.ownerNote}</p>

    {alerts.length > 0 && <section className="owner-card" aria-labelledby="owner-gst-updates">
      <h2 id="owner-gst-updates">{t.gstRuleUpdates}</h2>
      <ul>{alerts.map(alert => <li key={alert.id}>
        <h3>{alert.title} · <time dateTime={alert.date}>{alert.date}</time></h3>
        <p>{alert.message}</p>
      </li>)}</ul>
    </section>}
  </section>;
}
