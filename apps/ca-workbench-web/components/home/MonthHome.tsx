"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useAssistantFacts, useWorkbenchLanguage } from "../../lib/assistantContext";
import { matrixFacts } from "../../lib/assistantFacts";
import { IMPORT_TEXT } from "../../lib/importText";
import type { Client } from "../../lib/mock";
import { ACTION_LABEL, creditAtRisk, lakh, MONTH, nextStep, STAGE_LABEL, STAGES, stageOf, todos, type Action, type Stage } from "../../lib/month";
import { heldBack } from "../../lib/gst/prefile";
import { formatMoney } from "../../lib/money";
import { byPriority } from "../../lib/priority";
import { currentSession } from "../../lib/session";
import { WORKBENCH } from "../../lib/workbenchText";
import { ViewState } from "../app/ViewState";
import "./month.css";

const DONE: Record<Action, string> = { remind: "Reminded today", chase: "Suppliers reminded", send: "Sent for approval", resend: "Reminded again", open: "" };

export function MonthHome({ initialClients }: { initialClients: Client[] }) {
  return <ViewState><ClientQueue initialClients={initialClients} /></ViewState>;
}

function ClientQueue({ initialClients }: { initialClients: Client[] }) {
  const { lang } = useWorkbenchLanguage();
  if (currentSession()?.user?.demo === true && initialClients.length) return <MonthContent initialClients={initialClients} />;
  return <section className="panel empty" lang={lang}>
    <h1>{WORKBENCH[lang].emptyClients}</h1>
    <Link className="button-link primary" href="/import">{IMPORT_TEXT[lang].importTitle}</Link>
  </section>;
}

/** The CA's home: where the month stands, what to do today, and every client's next step. Demo buttons change this screen only. */
function MonthContent({ initialClients }: { initialClients: Client[] }) {
  const { lang } = useWorkbenchLanguage();
  const [clients, setClients] = useState(initialClients);
  const [done, setDone] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage | null>(null), [only, setOnly] = useState<Set<string> | null>(null);
  const [search, setSearch] = useState(""), [limit, setLimit] = useState(20), [message, setMessage] = useState("");

  const counts = Object.fromEntries(STAGES.map(s => [s, clients.filter(c => stageOf(c) === s).length])) as Record<Stage, number>;
  const monthly = clients.filter(c => c.filing === "Monthly"), dueLeft = monthly.filter(c => !c.filed).length;
  const risk = clients.reduce((n, c) => n + (c.filed ? 0 : creditAtRisk(c)), 0);
  const visible = useMemo(() => clients
    .filter(c => (!stage || stageOf(c) === stage) && (!only || only.has(c.id)) && `${c.businessName} ${c.gstin}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => Number(a.filed) - Number(b.filed) || byPriority(a, b)), [clients, stage, only, search]);
  useAssistantFacts(useMemo(() => matrixFacts(visible), [visible]));
  const topRisk = [...clients].filter(c => !c.filed).sort((a, b) => creditAtRisk(b) - creditAtRisk(a)).slice(0, 5), maxRisk = Math.max(1, creditAtRisk(topRisk[0] ?? clients[0]));

  const [held, setHeld] = useState<{ ids: string[]; names: string[] } | null>(null);
  function act(action: Action, ids: string[], anyway = false) {
    if (action === "send" && !anyway) {
      // Before you file: a return whose checks are not clear is held until the CA confirms it
      const flagged = heldBack(clients, ids);
      if (flagged.length) { setHeld({ ids, names: flagged.map(c => c.businessName) }); return; }
    }
    setHeld(null);
    if (action === "open") { setOnly(new Set(ids)); setStage(null); setMessage(`Showing ${ids.length} clients with bills to correct.`); return; }
    const set = new Set(ids);
    if (action === "send") setClients(list => list.map(c => set.has(c.id) ? { ...c, otpRequested: true } : c));
    setDone(previous => ({ ...previous, ...Object.fromEntries(ids.map(id => [id, DONE[action]])) }));
    setMessage(`${DONE[action]}: ${ids.length} ${ids.length === 1 ? "client" : "clients"}. Demo: no message was sent.`);
  }
  function pickStage(next: Stage | null) { setStage(current => current === next ? null : next); setOnly(null); setLimit(20); }

  const daysTo3b = 20 - MONTH.today;
  return <div className="month">
    {held && <section className="panel prefile-hold" role="alert" aria-labelledby="hold-title">
      <h2 id="hold-title">Before you file: {held.names.length === 1 ? "1 return has" : `${held.names.length} returns have`} checks that are not clear</h2>
      <p>{held.names.join(", ")}. Open the client to see the gap and the fix, or send anyway if you have already checked it.</p>
      <div className="prefile-hold-actions"><button type="button" className="primary" onClick={() => setHeld(null)}>Go back and check</button>
        <button type="button" onClick={() => act("send", held.ids, true)}>Send anyway</button></div>
    </section>}
    <section className="month-hero" aria-labelledby="month-title">
      <div className="month-head">
        <h1 id="month-title">{MONTH.today} November. GSTR-3B is due in {daysTo3b} days.</h1>
        <Link className="button-link" href="/import" lang={lang}>{IMPORT_TEXT[lang].importTitle}</Link>
      </div>
      <p className="month-sub">{MONTH.period} returns for {clients.length} clients. Sample clients, with the date fixed at {MONTH.today} Nov 2026.</p>
      <ol className="month-ruler" aria-label={`${MONTH.label}: day ${MONTH.today} of ${MONTH.days}`}>
        {Array.from({ length: MONTH.days }, (_, i) => i + 1).map(day => { const mark = MONTH.marks.find(m => m.day === day);
          return <li key={day} className={`${day < MONTH.today ? "past" : ""} ${day === MONTH.today ? "today" : ""} ${mark ? "mark" : ""}`} style={{ gridColumn: day }} aria-current={day === MONTH.today ? "date" : undefined}>
            <span className="sr-only">{day} November{mark ? `: ${mark.label}` : ""}{day === MONTH.today ? ", today" : ""}</span></li>; })}
        {MONTH.marks.map((m, i) => <li key={m.label} aria-hidden="true" className={`month-mark ${m.day < MONTH.today ? "passed" : ""}`} style={{ gridColumn: `${m.day} / span 6`, gridRow: i === 1 ? 3 : 2 }}><b>{m.day}</b> {m.label}</li>)}
      </ol>
      <dl className="month-figures">
        <div><dt>GSTR-3B still to file</dt><dd>{dueLeft}<small> of {monthly.length} monthly</small></dd></div>
        <div><dt>Credit at risk</dt><dd>{lakh(risk)}</dd></div>
        <div><dt>Waiting on clients</dt><dd>{counts.bills + counts.client}</dd></div>
        <div><dt>Filed</dt><dd>{counts.filed}<small> of {clients.length}</small></dd></div>
      </dl>
    </section>

    <section className="month-today" aria-labelledby="today-title">
      <h2 id="today-title">Do today</h2>
      <ul>{todos(clients).map((todo, i) => { const left = todo.ids.filter(id => !done[id]);
        return <li key={todo.id}><span className="todo-count">{todo.ids.length}</span><p>{todo.text}</p>
          {todo.id === "open" ? <button type="button" onClick={() => act("open", todo.ids)}>Show these clients</button>
            : left.length ? <button type="button" className={i === 0 ? "primary" : undefined} onClick={() => act(todo.id, left)}>{todo.id === "remind" ? "Remind all on WhatsApp" : todo.id === "chase" ? "Chase all suppliers" : todo.id === "send" ? "Send all for approval" : "Remind all again"}</button>
            : <span className="todo-done">✓ {DONE[todo.id]}</span>}</li>; })}</ul>
      <p className="live-status" role="status" aria-live="polite">{message}</p>
    </section>

    <section className="month-stages" aria-labelledby="stages-title">
      <h2 id="stages-title">Where every return is</h2>
      <div className="stage-bar">{STAGES.map(s => counts[s] > 0 && <button key={s} type="button" className={`seg seg-${s}`} style={{ flexGrow: counts[s] }} aria-pressed={stage === s} title={`${STAGE_LABEL[s]}: ${counts[s]} clients`} onClick={() => pickStage(s)}><span>{counts[s]}</span><span className="sr-only"> {STAGE_LABEL[s]}</span></button>)}</div>
      <div className="stage-legend" role="group" aria-label="Show clients by stage">{STAGES.map(s => <button key={s} type="button" aria-pressed={stage === s} onClick={() => pickStage(s)}><i className={`swatch seg-${s}`} aria-hidden="true" />{STAGE_LABEL[s]} <b>{counts[s]}</b></button>)}</div>
    </section>

    <section className="month-risk" aria-labelledby="risk-title">
      <h2 id="risk-title">Most credit at risk</h2>
      <p className="muted">Tax on bills that are missing from 2B or differ from it. It can be claimed once the supplier files or corrects.</p>
      <ul>{topRisk.map(c => <li key={c.id}><Link href={`/clients/${c.id}`}>{c.businessName}</Link><b>{formatMoney(creditAtRisk(c))}</b><span className="meter" aria-hidden="true"><i style={{ width: `${creditAtRisk(c) / maxRisk * 100}%` }} /></span></li>)}</ul>
    </section>

    <section className="month-clients" aria-labelledby="clients-title">
      <div className="clients-head"><h2 id="clients-title">{stage ? STAGE_LABEL[stage] : only ? "Bills to correct" : "All clients"} <span className="muted">{visible.length}</span></h2>
        {(stage || only) && <button type="button" onClick={() => { setStage(null); setOnly(null); }}>Show all clients</button>}</div>
      <label className="sr-only" htmlFor="client-search">Search clients</label>
      <input id="client-search" type="search" placeholder="Search by name or GSTIN" value={search} onChange={e => setSearch(e.target.value)} />
      <ul className="client-rows">{visible.slice(0, limit).map(c => { const step = nextStep(c), s = stageOf(c), note = done[c.id];
        return <li key={c.id}>
          <div className="row-name"><Link href={`/clients/${c.id}`}>{c.businessName}</Link><small>{c.gstin} · {c.filing === "QRMP" ? "Quarterly, due 22 Jan" : "Monthly, due 20 Nov"}</small></div>
          <p className="row-stage"><i className={`swatch seg-${s}`} aria-hidden="true" />{STAGE_LABEL[s]}</p>
          <p className="row-next">{step.text}</p>
          <div className="row-act">{note ? <span className="todo-done">✓ {note}</span>
            : step.action === "open" ? <Link className="button-link" href={`/clients/${c.id}`}>Open bills</Link>
            : step.action && <button type="button" onClick={() => act(step.action!, [c.id])}>{ACTION_LABEL[step.action]}</button>}</div>
        </li>; })}</ul>
      {visible.length > limit && <button type="button" className="month-more" onClick={() => setLimit(n => n + 20)}>Show {Math.min(20, visible.length - limit)} more ({visible.length - limit} not shown)</button>}
      {!visible.length && <p className="empty" role="status">No client matches “{search}”.</p>}
    </section>
  </div>;
}
