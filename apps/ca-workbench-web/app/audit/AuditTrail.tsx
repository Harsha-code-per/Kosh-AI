"use client";
import { HorizontalBarChart } from "../../components/app/charts";
import { WORKBENCH } from "../../lib/workbenchText";
import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { AUDIT_TEXT } from "../../lib/auditText";
import { SHARED_PAGE_TEXT } from "../../lib/sharedPageText";
import { invalidate, revalidate, scope } from "../../lib/cache";
import { currentSession } from "../../lib/session";
import { ApiError, call } from "../../lib/tallyApi";
import styles from "./audit.module.css";

type Verification = { valid: boolean; entries: number; first_bad_index: number | null };
type AuditEvent = {
  sequence: number; ts: number; tenant_id: string; action: string; actor_role: string;
  event_hash: string; prev_event_hash: string; [key: string]: unknown;
};
type Audit = Verification & { events: AuditEvent[] };
type Issue = "signIn" | "forbidden" | "loadFailed" | "verifyFailed";
const pageSize = 25;

function detailText(event: AuditEvent) {
  const { sequence, ts, tenant_id, action, actor_role, event_hash, prev_event_hash, ...details } = event;
  return JSON.stringify(details, null, 2);
}

function eventDate(event: AuditEvent) {
  const date = new Date(event.ts * 1000);
  return Number.isFinite(date.getTime()) ? date : null;
}

function issueFor(error: unknown, fallback: Issue): Issue {
  if (error instanceof ApiError && error.status === 401) return "signIn";
  if (error instanceof ApiError && error.status === 403) return "forbidden";
  return fallback;
}

export function AuditTrail() {
  const { lang } = useWorkbenchLanguage();
  const t = AUDIT_TEXT[lang];
  const [audit, setAudit] = useState<Audit | null>(null);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(pageSize);

  useEffect(() => {
    const session = currentSession();
    if (!session) {
      setAudit(null);
      setIssue("signIn");
      setLoading(false);
      return;
    }
    const { token } = session;
    const key = `audit:${scope(token)}:`;
    const controller = new AbortController();
    let live: Audit | undefined;
    void revalidate(key, async () => {
      const result = await call<Audit>("audit", { token, signal: controller.signal });
      live = { ...result, events: [...result.events].reverse() };
      return { ...live, events: live.events.slice(0, pageSize) };
    }, value => {
      if (!controller.signal.aborted) setAudit(live ?? value);
    }).catch(error => {
      if (controller.signal.aborted) return;
      const next = issueFor(error, "loadFailed");
      if (next !== "loadFailed") {
        invalidate(key);
        setAudit(null);
      }
      setIssue(next);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setIssue(null);
    setLoading(true);
    setAttempt(n => n + 1);
  }

  async function verify() {
    const session = currentSession();
    if (!session) {
      setAudit(null);
      setIssue("signIn");
      return;
    }
    setVerifying(true);
    setIssue(null);
    try {
      const result = await call<Verification>("audit/verify", { token: session.token });
      if (result.entries !== audit?.entries || result.valid !== audit.valid || result.first_bad_index !== audit.first_bad_index) {
        invalidate(`audit:${scope(session.token)}:`);
        refresh();
      }
      setAudit(previous => previous && { ...previous, ...result });
    } catch (error) {
      const next = issueFor(error, "verifyFailed");
      if (next !== "verifyFailed") {
        invalidate(`audit:${scope(session.token)}:`);
        setAudit(null);
      }
      setIssue(next);
    } finally {
      setVerifying(false);
    }
  }

  const date = useMemo(() => new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }), [lang]);
  const last = audit?.events[0] && eventDate(audit.events[0]);
  const actions = useMemo(() => [...new Set(audit?.events.map(event => event.action))].sort(), [audit]);
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return audit?.events.filter(event => (!action || event.action === action) &&
      (!query || [`#${event.sequence}`, event.action, event.actor_role, eventDate(event)?.toLocaleString(lang),
        event.event_hash, event.prev_event_hash, detailText(event)].join(" ").toLowerCase().includes(query))) ?? [];
  }, [audit, action, search, lang]);
  const chainStatus = audit?.valid ? t.verified : audit?.first_bad_index == null
    ? t.unknownBreak : t.broken.replace("{n}", String(audit.first_bad_index + 1));

  return <div lang={lang}>
    <section className="page-heading"><div><h1>{t.title}</h1><p className="muted">{SHARED_PAGE_TEXT[lang].scope}</p><p className="muted">{t.proof} {t.limit}</p></div>
      {audit && <button className="primary" type="button" disabled={loading || verifying} onClick={() => void verify()}>{verifying ? t.verifying : t.verify}</button>}
    </section>
    {issue && <section className="panel exceptions" role="status">
      <p>{t[issue]}</p>
      {issue === "signIn" && <Link className="button-link primary" href="/signin">{t.signInLink}</Link>}
      {issue === "loadFailed" && <button type="button" onClick={refresh}>{t.retry}</button>}
    </section>}
    {loading && !audit && <section className="workspace-skeleton" role="status" aria-busy="true">
      <p>{t.loading}</p>
      <div className={`summary ${styles.summary}`} aria-hidden="true">{[0, 1, 2].map(i => <div key={i} className="tile skeleton-tile" />)}</div>
      <div className="skeleton-panel" aria-hidden="true" />
    </section>}
    {audit && <>
      <section className={`summary ${styles.summary}`} aria-label={t.title}>
        <div className="tile tile-0"><span>{t.entries}</span><strong>{audit.entries}</strong></div>
        <div className="tile tile-1" aria-live="polite"><span>{t.status}</span><strong className="amount">
          <span className={`chip ${audit.valid ? "success" : "warning"}`}><span aria-hidden="true">{audit.valid ? "✓ " : "! "}</span>
            {chainStatus}
          </span></strong></div>
        <div className="tile tile-2"><span>{t.last}</span><strong className="amount">{last ? date.format(last) : "—"}</strong></div>
      </section>
      {audit.events.length > 0 && <div className="charts-grid charts-single">
        <HorizontalBarChart lang={lang} title={WORKBENCH[lang].chartAudit} unit={WORKBENCH[lang].unitEvents} data={[...Map.groupBy(audit.events, event => event.action)]
          .map(([action, items]) => ({ label: action.charAt(0) + action.slice(1).toLowerCase().replaceAll("_", " "), value: items.length })).sort((a, b) => b.value - a.value).slice(0, 8)} />
      </div>}
      <section className="panel" aria-labelledby="audit-timeline">
        <div className="panel-heading"><h2 id="audit-timeline">{t.timeline}</h2></div>
        <div className="toolbar">
          <div className="search"><label htmlFor="audit-search">{t.search}</label><input id="audit-search" type="search" value={search} onChange={e => { setSearch(e.target.value); setLimit(pageSize); }} /></div>
          <div><label htmlFor="audit-action">{t.action}</label><select id="audit-action" value={action} onChange={e => { setAction(e.target.value); setLimit(pageSize); }}>
            <option value="">{t.all}</option>{actions.map(value => <option key={value}>{value}</option>)}
          </select></div>
        </div>
        {visible.length ? <div className={`table-region ${styles.table}`} role="region" aria-labelledby="audit-timeline" tabIndex={0}>
          <table><thead><tr><th scope="col" aria-sort="descending">#</th><th scope="col">{t.time}</th><th scope="col">{t.actor}</th><th scope="col">{t.action}</th><th scope="col">{t.details}</th></tr></thead>
            <tbody>{visible.slice(0, limit).map(event => {
              const expanded = open === event.sequence;
              const detailId = `audit-event-${event.sequence}`;
              const timestamp = eventDate(event);
              return <Fragment key={event.sequence}>
                <tr>
                  <th scope="row" className="mono">{event.sequence}</th>
                  <td>{timestamp ? <time dateTime={timestamp.toISOString()}>{date.format(timestamp)}</time> : "—"}</td>
                  <td><span className="chip neutral">{event.actor_role}</span></td><td className="mono">{event.action}</td>
                  <td><button type="button" aria-expanded={expanded} aria-controls={detailId} aria-label={`${t.details} #${event.sequence}`} onClick={() => setOpen(expanded ? null : event.sequence)}>
                    <span aria-hidden="true">{expanded ? "▾" : "▸"} </span>{t.details}
                  </button></td>
                </tr>
                <tr hidden={!expanded} id={detailId}><td colSpan={5} className={styles.details}>{expanded && <>
                  <dl><dt>{t.hash}</dt><dd><code>{event.event_hash}</code></dd>
                    <dt>{t.previous}</dt><dd><code>{event.prev_event_hash}</code></dd></dl>
                  <pre>{detailText(event)}</pre>
                </>}</td></tr>
              </Fragment>;
            })}</tbody>
          </table>
          {visible.length > limit && <div className="table-more"><button type="button" onClick={() => setLimit(limit + pageSize)}>{t.more}</button></div>}
        </div> : <p className="empty" role="status">{audit.entries ? t.noMatch : t.empty}</p>}
      </section>
    </>}
  </div>;
}
