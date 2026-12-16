"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SaveToAccount } from "../../../components/app/SaveToAccount";
import { useAssistantFacts, useWorkbenchLanguage } from "../../../lib/assistantContext";
import type { AssistantFacts } from "../../../lib/assistantFacts";
import { COMPLIANCE, fillCompliance } from "../../../lib/complianceText";
import { downloadIcs } from "../../../lib/export/downloadIcs";
import { decimalPaise } from "../../../lib/money";
import { NOTICE_TEXT } from "../../../lib/noticeText";
import { classifyNotice } from "../../../lib/notices/classify";
import { deadlineStatus, noticeDeadline, NOTICE_AS_OF } from "../../../lib/notices/deadline";
import { NOTICE_EXAMPLES } from "../../../lib/notices/examples";
import { extractNotice, parseNoticeDate, type NoticeDetails } from "../../../lib/notices/extract";
import { noticeGuidance, NOTICE_REVIEW } from "../../../lib/notices/guidance";
import { MAX_NOTICE_LENGTH } from "../../../lib/notices/input";
import type { Lang } from "../../../lib/ownerText";
import { useWorkspace } from "../../../lib/useWorkspace";
import { NOTICE_PROGRESS, type NoticeProgress } from "../../../lib/sharedPages";
import { SHARED_PAGE_TEXT } from "../../../lib/sharedPageText";
import { workspaceTabKeys } from "../../../lib/workspacePrefs";
import { displayDate, StatusChip } from "../presentation";
import { NoticeDetailsTable, type DetailField } from "./NoticeDetails";
import { checklistKey, parseTracker, readTracker, saveTracker, type TrackedNotice } from "./session";

type Analysis = {
  text: string;
  classification: ReturnType<typeof classifyNotice>;
  original: NoticeDetails;
  details: NoticeDetails;
  edited: Partial<Record<DetailField, true>>;
  trackedId?: number;
};
type Message = "tracked" | "updated" | "removed";

function deadlineSource(t: typeof NOTICE_TEXT.en, source: NonNullable<TrackedNotice["source"]>, edited?: boolean) {
  if (!edited) return t[source];
  return source === "typical" ? `${t.typical} · ${t.corrected}` : t.corrected;
}

function DeadlineChip({ status, lang }: { status: ReturnType<typeof deadlineStatus>["status"]; lang: Lang }) {
  return status === "dueSoon"
    ? <span className="chip warning"><span aria-hidden="true">◷ </span>{NOTICE_TEXT[lang].dueSoon}</span>
    : <StatusChip {...{ status, lang }} />;
}

export function NoticeAssistant() {
  const { lang } = useWorkbenchLanguage(), t = NOTICE_TEXT[lang];
  const [text, setText] = useState("");
  const [asOf, setAsOf] = useState(NOTICE_AS_OF);
  const [analysis, setAnalysis] = useState<Analysis>();
  const [tracked, setTracker] = useState<TrackedNotice[]>();
  const [trackerReady, setTrackerReady] = useState(false);
  const tracker = tracked ?? [];
  const [checklist, setChecklist] = useState<{ key?: string; checked: string[] }>({ checked: [] });
  const [restoringChecks, setRestoringChecks] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState<Message>();
  const [copyMessage, setCopyMessage] = useState<"copied" | "manualCopy">();
  const paste = useRef<HTMLTextAreaElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const outline = useRef<HTMLTextAreaElement>(null);
  const trackerHeading = useRef<HTMLHeadingElement>(null);
  const analysedText = analysis?.text;
  const type = analysis?.classification.type;
  const details = analysis?.details;
  const guide = type && noticeGuidance(type, lang);
  const due = useMemo(() => type && details ? noticeDeadline(type, details, asOf) : undefined, [type, details, asOf]);
  const correctedDeadline = Boolean(due && (due.source === "explicit" ? analysis?.edited.explicitDueDate : analysis?.edited.noticeDate || analysis?.edited.responseWindow));
  const sourceLabel = due && deadlineSource(t, due.source, correctedDeadline);
  const firstAmount = details?.amounts?.[0];
  const sorted = [...tracker].sort((a, b) => (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99") || a.id - b.id);
  const calendarEvents = sorted.flatMap(row => {
    if (!row.calendarId || !row.dueDate || row.dueDate === "9999-12-31") return [];
    const form = row.type === "unknown" ? noticeGuidance(row.type, lang).title : row.type;
    return [{
      id: `notice-${row.calendarId}`, date: row.dueDate, form, summary: `${form} · ${t.deadline}`,
      period: row.period, source: [row.source ? t[row.source] : t.unknownDeadlineSource, row.edited && t.corrected].filter(Boolean).join(" · "),
      detail: row.reference && `${t.reference} · ${row.reference}`, categories: [t.tracker],
    }];
  });

  useEffect(() => {
    try {
      if (sessionStorage.getItem(workspaceTabKeys.notices) === null) return;
      const stored = readTracker();
      const migrated = stored.map(row => row.calendarId ? row : { ...row, calendarId: crypto.randomUUID() });
      setTracker(migrated);
      if (migrated.some((row, index) => row !== stored[index])) saveTracker(migrated);
    } catch { setStorageError(true); }
    finally { setTrackerReady(true); }
  }, []);

  const trackerData = useMemo(() => tracked && { items: tracked }, [tracked]);
  const workspace = useWorkspace({ feature: "saveNotices", kind: "notice", id: "tracker" }, trackerData, ({ items }) => {
    updateTracker(items);
    setAnalysis(current => current && { ...current, trackedId: undefined });
  }, data => {
    if (!Array.isArray(data.items)) return;
    const items = parseTracker(data.items);
    if (items.length === data.items.length && new Set(items.map(row => row.id)).size === items.length) return { items };
  }, { ready: trackerReady });

  useEffect(() => {
    if (!analysedText) return;
    resultHeading.current?.focus();
    let active = true;
    void checklistKey(analysedText).then(key => {
      if (!active) return;
      const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
      setChecklist({ key, checked: Array.isArray(stored) ? stored.filter(value => typeof value === "string") : [] });
    }).catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setRestoringChecks(false); });
    return () => { active = false; };
  }, [analysedText]);

  useAssistantFacts(useMemo<AssistantFacts>(() => ({ topic: t.title, items: [
    ...(type ? [{ key: "notice_type", label: t.type, value: type, unit: "text" as const }] : []),
    ...(due ? [
      { key: "due_date", label: t.dueDate, value: due.dueDate, unit: "date" as const },
      { key: "days_left", label: t.daysLeftLabel, value: due.daysLeft, unit: "count" as const },
      { key: "deadline_source", label: t.deadline, value: sourceLabel ?? t[due.source], unit: "text" as const },
      { key: "as_of", label: t.asOf, value: asOf, unit: "date" as const },
    ] : []),
    ...(firstAmount === undefined ? [] : [{
      key: "notice_amount", label: t.firstAmount, value: decimalPaise(firstAmount), unit: "INR" as const,
    }]),
    { key: "tracked_notices", label: t.tracker, value: tracker.length, unit: "count" },
  ] }), [type, due, sourceLabel, asOf, firstAmount, t, tracker.length]));

  function changeText(value: string) {
    setText(value.slice(0, MAX_NOTICE_LENGTH));
    setAnalysis(undefined);
    setChecklist({ checked: [] });
    setMessage(undefined);
    setCopyMessage(undefined);
  }

  function loadText(value: string) {
    changeText(value);
    paste.current?.focus();
  }

  function updateTracker(next: TrackedNotice[]) {
    setTracker(next);
    try { saveTracker(next); } catch { setStorageError(true); }
  }

  function track() {
    if (!analysis) return;
    const id = analysis.trackedId ?? Math.max(0, ...tracker.map(row => row.id)) + 1;
    const existing = tracker.find(row => row.id === id);
    const calendarId = existing?.calendarId ?? crypto.randomUUID();
    updateTracker([...tracker.filter(row => row.id !== id), {
      id, calendarId, type: analysis.classification.type, reference: analysis.details.reference,
      period: analysis.details.taxPeriod ?? analysis.details.financialYear,
      dueDate: due?.dueDate, source: due?.source, edited: correctedDeadline, progress: existing?.progress,
    }]);
    setAnalysis({ ...analysis, trackedId: id });
    setMessage(analysis.trackedId === undefined ? "tracked" : "updated");
  }

  async function copyOutline() {
    const field = outline.current;
    if (!field) return;
    try {
      await navigator.clipboard.writeText(field.value);
      if (outline.current === field) setCopyMessage("copied");
    } catch {
      if (outline.current !== field) return;
      field.focus();
      field.select();
      setCopyMessage("manualCopy");
    }
  }

  return <div className="compliance notices" lang={lang}>
    <header className="page-heading">
      <div><h1>{t.title}</h1><p className="muted">{t.intro}</p></div>
      <label>{t.asOf}<input type="date" value={asOf} onChange={event => {
        const value = event.target.value;
        if (parseNoticeDate(value) === value) setAsOf(value);
      }} /></label>
    </header>

    <section className="panel" aria-labelledby="notice-paste">
      <div className="panel-heading"><h2 id="notice-paste"><label htmlFor="notice-text">{t.paste}</label></h2></div>
      <div className="panel-body">
        <p id="notice-privacy" className="muted">{t.privacy} {t.session}</p>
        <p className="notice-caveat">{NOTICE_REVIEW[lang]}</p>
        <form onSubmit={event => {
          event.preventDefault();
          if (!text.trim()) return;
          if (analysis) { resultHeading.current?.focus(); return; }
          const original = extractNotice(text);
          setRestoringChecks(true);
          setAnalysis({ text, classification: classifyNotice(text), original, details: original, edited: {} });
          setMessage(undefined);
        }}>
          <textarea id="notice-text" ref={paste} rows={8} maxLength={MAX_NOTICE_LENGTH} value={text} spellCheck={false} autoComplete="off"
            aria-describedby="notice-privacy notice-limit" onChange={event => changeText(event.target.value)} />
          <small id="notice-limit">{fillCompliance(t.limit, { count: text.length, max: MAX_NOTICE_LENGTH })}</small>
          <div className="notice-actions" role="group" aria-label={t.examples}>
            <span>{t.examples}</span>
            {NOTICE_EXAMPLES.map(example => <button type="button" key={example.type} onClick={() => loadText(example.text)}>{example.type}</button>)}
          </div>
          <div className="notice-actions">
            <button type="submit" className="primary" disabled={!text.trim()}>{t.analyse}</button>
            <button type="button" disabled={!text} onClick={() => loadText("")}>{t.clear}</button>
          </div>
        </form>
      </div>
    </section>

    {analysis && guide && <>
      <section className="panel" aria-labelledby="notice-result">
        <div className="panel-heading">
          <h2 id="notice-result" tabIndex={-1} ref={resultHeading}>{t.result}</h2>
          <button type="button" onClick={track}>{analysis.trackedId === undefined ? t.track : t.update}</button>
        </div>
        <div className="panel-body">
          <p className="notice-feedback" role="status">{message && message !== "removed" ? t[message] : ""}</p>
          <h3>{type === "unknown" ? guide.title : <>{type} · {guide.title}</>}</h3>
          <p>{t.confidence} · {t[analysis.classification.confidence]}</p>
          <p className="muted">{analysis.classification.evidence.length ? <>{t.evidence} · {analysis.classification.evidence.join(" · ")}</> : t.noEvidence}</p>
          <section className="notice-deadline" aria-labelledby="notice-deadline-title">
            <h3 id="notice-deadline-title">{t.deadline}</h3>
            <div aria-live="polite">
              {due ? <>
                <p className="notice-deadline-date"><time dateTime={due.dueDate}>{displayDate(due.dueDate, lang)}</time>
                  <DeadlineChip lang={lang} status={due.status} />
                  <span>{fillCompliance(due.daysLeft < 0 ? t.daysOverdue : due.daysLeft === 0 ? COMPLIANCE[lang].dueToday : t.daysLeft, { days: Math.abs(due.daysLeft) })}</span>
                </p>
                <p className="muted">{sourceLabel}</p>
              </> : <p>{t.noDueDate}</p>}
              {!analysis.details.explicitDueDate && analysis.details.unparsedDeadline && <p>{t.unreadable}</p>}
              {due?.source === "stated" && analysis.details.receiptBased && <p className="notice-caveat">{t.receipt}</p>}
            </div>
            <p className="footnote">{t.weekend}</p>
          </section>
          <NoticeDetailsTable {...analysis} lang={lang} onEdit={(field, next) => {
            setAnalysis({ ...analysis, details: next, edited: { ...analysis.edited, [field]: true } });
            setMessage(undefined);
          }} />
        </div>
      </section>

      <section className="panel" aria-labelledby="notice-guidance">
        <div className="panel-heading"><h2 id="notice-guidance">{t.meaning}</h2></div>
        <div className="panel-body notice-guidance">
          <p>{guide.meaning}</p>
          <p><strong>{t.seriousness} · {t[guide.severity]}</strong> {guide.risk}</p>
          {(type === "DRC-01" || type === "DRC-01A") && <p className="footnote">{t.demandYears}</p>}
          <fieldset>
            <legend>{t.checklist}</legend>
            {guide.checklist.map(({ key, label }) => <label className="check-field" key={key}>
              <input type="checkbox" disabled={restoringChecks} checked={checklist.checked.includes(key)} onChange={event => {
                const checked = event.target.checked ? [...checklist.checked, key] : checklist.checked.filter(item => item !== key);
                setChecklist({ ...checklist, checked });
                if (!checklist.key) return;
                try { sessionStorage.setItem(checklist.key, JSON.stringify(checked)); } catch { setStorageError(true); }
              }} />{label}
            </label>)}
          </fieldset>
          <h3>{t.route}</h3><p>{guide.route}</p>
          <label htmlFor="notice-outline">{t.outline}</label>
          <textarea id="notice-outline" ref={outline} value={guide.outline} readOnly rows={8} />
          <div className="notice-actions">
            <button type="button" onClick={() => void copyOutline()}>{t.copy}</button>
            <p role="status">{copyMessage && t[copyMessage]}</p>
          </div>
        </div>
      </section>
    </>}

    <section className="panel" aria-labelledby="notice-tracker">
      <div className="panel-heading"><h2 id="notice-tracker" ref={trackerHeading} tabIndex={-1}>{t.tracker}</h2>
        <div className="no-print">
          <button type="button" disabled={!calendarEvents.length}
            aria-describedby={!calendarEvents.length ? "notice-export-empty" : undefined}
            onClick={() => downloadIcs(`kosh-notices-${asOf.slice(0, 7)}.ics`, calendarEvents, 3)}>{t.addToCalendar}</button>
          {!calendarEvents.length && <small id="notice-export-empty">{t.noCalendarExport}</small>}
        </div>
      </div>
      <div className="panel-body">
        <SaveToAccount {...{ lang, workspace }} />
        {sorted.length === 0 ? <p className="muted">{t.empty}</p> :
          <div className="table-region notice-table">
            <table>
              <caption className="sr-only">{t.tracker}</caption>
              <thead><tr><th scope="col">{t.type}</th><th scope="col">{t.dueDate}</th><th scope="col">{t.status}</th></tr></thead>
              <tbody>{sorted.map(row => {
                const label = row.type === "unknown" ? noticeGuidance("unknown", lang).title : row.type;
                const status = row.dueDate && deadlineStatus(row.dueDate, asOf).status;
                return <tr key={row.id}>
                  <th scope="row">{label}<small>#{row.id}{row.reference && ` · ${row.reference}`}</small></th>
                  <td>{row.dueDate ? <time dateTime={row.dueDate}>{displayDate(row.dueDate, lang)}</time> : "—"}
                    {row.source && <small>{deadlineSource(t, row.source, row.edited)}</small>}</td>
                  <td>{status ? <DeadlineChip {...{ lang, status }} /> : <span className="chip neutral">{t.noDate}</span>}
                    <label>{SHARED_PAGE_TEXT[lang].caProgress}<select value={row.progress ?? "tracked"}
                      onChange={event => {
                        const progress = event.target.value as NoticeProgress;
                        updateTracker(tracker.map(entry => entry.id === row.id ? { ...entry, progress } : entry));
                      }}>
                      {NOTICE_PROGRESS.map(value => <option key={value} value={value}>{SHARED_PAGE_TEXT[lang].progress[value]}</option>)}
                    </select></label>
                    <button className="notice-remove" type="button" aria-label={fillCompliance(t.removeEntry, { entry: `${label} #${row.id}` })}
                      onClick={() => {
                        updateTracker(tracker.filter(entry => entry.id !== row.id));
                        if (analysis?.trackedId === row.id) setAnalysis({ ...analysis, trackedId: undefined });
                        setMessage("removed");
                        trackerHeading.current?.focus();
                      }}>{t.remove}</button></td>
                </tr>;
              })}</tbody>
            </table>
          </div>}
        {storageError && <p className="footnote" role="status">{t.storageError}</p>}
        <p className="notice-feedback muted" role="status">{message === "removed" ? t.removed : ""}</p>
      </div>
    </section>
  </div>;
}
