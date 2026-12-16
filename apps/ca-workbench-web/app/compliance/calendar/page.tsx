"use client";

import { useMemo, useState } from "react";
import { PrintButton, PrintFooter, PrintMetadata } from "../../../components/app/PrintButton";
import { useAssistantFacts, useWorkbenchLanguage } from "../../../lib/assistantContext";
import type { AssistantFacts } from "../../../lib/assistantFacts";
import { addDays, addMonths, dateMs, dayDifference } from "../../../lib/compliance/dates";
import { registrationDeadlines, type CalendarEntry, type Registration } from "../../../lib/compliance/registrationDeadlines";
import { SharedPage } from "../../../components/app/SharedPage";
import { SHARED_PAGE_TEXT } from "../../../lib/sharedPageText";
import { useSharedResource } from "../../../lib/useSharedResource";
import { FORMS, type ComplianceForm } from "../../../lib/compliance/gstDeadlines";
import { COMPLIANCE, fillCompliance } from "../../../lib/complianceText";
import { downloadIcs } from "../../../lib/export/downloadIcs";
import { displayDate, StatusChip } from "../presentation";
import { LateFeeCalculator } from "./LateFeeCalculator";
import { BarChart } from "../../../components/app/charts";
import { WORKBENCH } from "../../../lib/workbenchText";

/** Today's date in India (YYYY-MM-DD). Statutory due dates are rule-based, so the calendar runs on the real clock. */
const indiaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
function windowFor(asOf: string, registrations: Registration[]) {
  const upcomingDeadlines = Array.from({ length: 13 }, (_, offset) =>
    registrationDeadlines(addMonths(asOf, offset).slice(0, 7), registrations)).flat().filter(entry => entry.date >= asOf);
  return {
    weekEnd: addDays(asOf, (7 - new Date(dateMs(asOf)).getUTCDay()) % 7),
    next30Days: upcomingDeadlines.filter(entry => entry.date <= addDays(asOf, 29)),
    upcomingDeadlines,
  };
}
type Batch = "all" | "Monthly" | "QRMP";

export default function CalendarPage() {
  return <SharedPage owner={token => <Calendar key={token} token={token} owner />}
    staff={token => <Calendar key={token} token={token} owner={false} />} />;
}

const emptyRegistrations: Registration[] = [];
const registrationForms = FORMS.filter(form => form === "GSTR-1" || form === "GSTR-3B" || form === "PMT-06");

function Calendar({ token, owner }: { token: string; owner: boolean }) {
  const { lang } = useWorkbenchLanguage(), t = COMPLIANCE[lang], w = WORKBENCH[lang];
  const copy = SHARED_PAGE_TEXT[lang];
  const { data, state, refresh } = useSharedResource<{ registrations: Registration[] }>("compliance/calendar", token);
  const registrations = data?.registrations ?? emptyRegistrations;
  const [asOf] = useState(indiaToday);
  const [month, setMonth] = useState(asOf.slice(0, 7));
  const { weekEnd, next30Days, upcomingDeadlines } = useMemo(() => windowFor(asOf, registrations), [asOf, registrations]);
  const [batch, setBatch] = useState<Batch>("all");
  const [form, setForm] = useState<ComplianceForm | "all">("all");

  const { agenda, next, week, next30 } = useMemo(() => {
    const select = (entries: CalendarEntry[]) => entries.flatMap(entry => {
      if (form !== "all" && entry.form !== form) return [];
      const filtered = batch === "all" ? entry.registrations : entry.registrations.filter(registration => registration.filing === batch);
      return filtered.length ? [{ ...entry, registrations: filtered }] : [];
    });
    const agenda = new Map<string, CalendarEntry[]>();
    const monthRows = month ? select(registrationDeadlines(month, registrations)) : [];
    for (const entry of monthRows) {
      const sameDay = agenda.get(entry.date);
      if (sameDay) sameDay.push(entry);
      else agenda.set(entry.date, [entry]);
    }
    const upcoming = select(next30Days);
    const count = (entries: CalendarEntry[]) => entries.reduce((sum, entry) => sum + entry.registrations.length, 0);
    return { agenda, next: select(upcomingDeadlines)[0], week: count(upcoming.filter(entry => entry.date <= weekEnd)),
      next30: count(upcoming) };
  }, [month, batch, form, weekEnd, next30Days, upcomingDeadlines, registrations]);

  useAssistantFacts(useMemo<AssistantFacts>(() => ({ topic: owner ? copy.calendar : t.calendarTitle, items: [
    { key: "next_due_date", label: t.nextDue, value: next
      ? `${next.date} · ${next.form === "Advance tax" ? t.advanceTax : next.form === "TDS" ? t.tds : next.form}`
      : t.noUpcoming, unit: next ? "date" : "text" },
    { key: "due_this_week", label: t.week, value: week, unit: "count" },
    { key: "within_30_days", label: t.next30, value: next30, unit: "count" },
  ] }), [t, next, week, next30, owner, copy.calendar]));

  function exportAgenda() {
    const events = [...agenda].flatMap(([date, rows]) => [...Map.groupBy(rows, row => row.form)].map(([form, entries]) => {
      const label = form === "Advance tax" ? t.advanceTax : form === "TDS" ? t.tds : form;
      const periods = [...new Set(entries.map(entry => entry.period))].join(", ");
      const sources = [...new Set(entries.map(entry => entry.source === "standard" ? t.standard :
        fillCompliance(t.extension, { date: displayDate(entry.standardDate, lang) })))];
      const clients = new Set(entries.flatMap(entry => entry.registrations.map(client => client.id)));
      return {
        id: `deadline-${date}-${form.replaceAll(" ", "-")}`, date, summary: label, form: label,
        period: fillCompliance(t.period, { period: periods }), source: sources.join(" · "),
        detail: [...clients].join(", "),
        categories: [form === "TDS" || form === "Advance tax" ? form : "GST"],
      };
    }));
    downloadIcs(`kosh-deadlines-${month}.ics`, events, true);
  }

  return <div className="compliance" lang={lang}>
    <header className="page-heading">
      <div><h1>{owner ? copy.calendar : t.calendarTitle}</h1>
        <PrintMetadata source={copy.calendarNote} />
        {month && <p className="print-only"><time dateTime={month}>{month}</time> · {!owner && batch !== "all" && (batch === "Monthly" ? t.monthly : batch)}
          {" · "}{form === "all" ? t.allForms : form === "Advance tax" ? t.advanceTax : form === "TDS" ? t.tds : form}</p>}
        <p className="muted">{fillCompliance(t.asOf, { date: displayDate(asOf, lang) })}</p>
        <p className="footnote">{copy.calendarNote}</p>{!owner && <p className="footnote">{copy.scope}</p>}</div>
      <div className="export-heading-actions no-print"><label>{t.month}<input type="month" value={month} min="1901-01" max="9998-12" onChange={event => {
        const value = event.target.value;
        if (value === "" || /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= "1901-01" && value <= "9998-12") setMonth(value);
      }} /></label><PrintButton /></div>
    </header>
    {state === "loading" && <p role="status">{copy.loading}</p>}
    {state === "failed" && <p role="status">{copy.failed} <button onClick={refresh}>{copy.retry}</button></p>}
    {data?.registrations.length === 0 && <p>{copy.noRegistrations}</p>}
    {!owner && <>
    <section className="summary" aria-label={t.agenda}>
      {([[t.week, week, t.weeklyWindow], [t.next30, next30, t.rollingWindow]] as const)
        .map(([label, count, note], i) => <div className={`tile tile-${i}`} key={label}><span>{label}</span><strong>{count}</strong><small>{note}</small></div>)}
    </section>
    <div className="charts-grid charts-single">
      <BarChart lang={lang} title={w.chartDeadlines} unit={w.unitFilings} data={Array.from({ length: 6 }, (_, offset) => {
        const key = addMonths(asOf, offset).slice(0, 7);
        return { label: new Date(`${key}-01T00:00:00Z`).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { month: "short", year: "2-digit", timeZone: "UTC" }),
          value: upcomingDeadlines.filter(entry => entry.date.startsWith(key)).reduce((sum, entry) => sum + entry.registrations.length, 0), highlight: key === month };
      })} />
    </div>
    <a className="button-link compliance-calculator-link" href="#late-fee-heading">{t.calculator}</a>
    </>}
    <div className={owner ? undefined : "compliance-calendar-grid"}>
    <section className="panel" aria-labelledby="agenda-heading">
      <div className="panel-heading"><h2 id="agenda-heading">{t.agenda}</h2>
        <div className="no-print">
          <button type="button" disabled={!agenda.size} aria-describedby={!agenda.size ? "agenda-export-empty" : undefined}
            onClick={exportAgenda}>{t.addToCalendar}</button>
          {!agenda.size && <small id="agenda-export-empty">{t.noCalendarExport}</small>}
        </div>
      </div>
      <div className="panel-body">
        <div className="compliance-controls">
          {!owner && <label>{t.batch}<select value={batch} onChange={event => setBatch(event.target.value as Batch)}>
            <option value="all">{t.all}</option><option value="Monthly">{t.monthly}</option><option>QRMP</option>
          </select></label>}
          <label>{t.form}<select value={form} onChange={event => setForm(event.target.value as typeof form)}>
            <option value="all">{t.allForms}</option>
            {registrationForms.map(value => <option key={value} value={value}>{value}</option>)}
          </select></label>
        </div>
        <p><strong>{t.nextDue}</strong> · {next ? <><time dateTime={next.date}>{displayDate(next.date, lang)}</time>
          {" · "}{next.form}</> : t.noUpcoming}</p>
      </div>
      {agenda.size === 0 ? <p className="empty" role="status">{t.noDeadlines}</p> :
        <ol className="compliance-agenda">
          {[...agenda].map(([date, rows]) => {
            const days = dayDifference(date, asOf);
            const status = days === 0 ? "dueToday" : date <= weekEnd ? "dueSoon" : "upcoming";
            return <li className="compliance-day" key={date}>
              <h3><time dateTime={date}>{displayDate(date, lang, true)}</time>{days >= 0 && <><br /><StatusChip {...{ lang, status }} /></>}</h3>
              <ul>{rows.map(entry => <li key={`${entry.form}/${entry.period}`}>
                <div className="compliance-agenda-heading"><strong>{entry.form === "Advance tax" ? t.advanceTax : entry.form === "TDS" ? t.tds : entry.form}</strong>
                  <span className="muted">{fillCompliance(t.period, { period: entry.period })}</span>
                  <span className="muted">{entry.source === "standard" ? t.standard :
                    fillCompliance(t.extension, { date: displayDate(entry.standardDate, lang) })}{entry.reference && ` · ${entry.reference}`}</span></div>
                {entry.weekend && <small>{t.weekend}</small>}
                {entry.holiday && <small>{fillCompliance(t.holiday, { name: entry.holiday })}</small>}
                <p className="muted">{copy.registration} · {entry.registrations.map(registration => registration.id).join(", ")}</p>
              </li>)}</ul>
            </li>;
          })}
        </ol>}
    </section>
    {!owner && <LateFeeCalculator lang={lang} />}
    </div>
    <PrintFooter />
  </div>;
}
