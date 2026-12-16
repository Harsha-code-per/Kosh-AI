"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { formatMoney } from "../../../lib/money";
import type { Lang } from "../../../lib/ownerText";
import { readReply, REPLY_TEXT, sendReply, type Answer, type ReplyError, type ReplyView } from "../../../lib/supplierReply";

const LANGS: [Lang, string][] = [["en", "English"], ["hi", "हिन्दी"], ["kn", "ಕನ್ನಡ"]];
const rupees = (s: string) => formatMoney(Math.round(Number(s) * 100));
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The supplier's page: one invoice, three answers, no account. */
export function SupplierReply() {
  const token = String(useParams<{ token: string }>().token ?? "");
  const [lang, setLang] = useState<Lang>("en"), t = REPLY_TEXT[lang];
  const [view, setView] = useState<ReplyView | { error: ReplyError }>();
  const [answer, setAnswer] = useState<Answer>(), [by, setBy] = useState(""), [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Answer>(), [error, setError] = useState<ReplyError>();
  useEffect(() => { readReply(token).then(v => { setView(v); if ("answer" in v && v.answer) { setAnswer(v.answer.answer); setBy(v.answer.by ?? ""); } }); }, [token]);
  async function send() {
    if (!answer) return;
    setBusy(true); setError(undefined);
    const r = await sendReply(token, answer, by || undefined);
    setBusy(false);
    if ("error" in r) setError(r.error); else setSent(answer);
  }
  const today = new Date(), last = new Date(today.getTime() + 60 * 86400_000);
  return <main className="reply" lang={lang}>
    <nav className="reply-langs" aria-label="Language">{LANGS.map(([id, name]) =>
      <button key={id} type="button" aria-pressed={lang === id} onClick={() => setLang(id)}>{name}</button>)}</nav>
    {!view ? <p role="status">{t.loading}</p> : "error" in view ? <p className="reply-error" role="alert">{t.errors[view.error]}</p> : <>
      <h1>{t.title(view.buyer_name)}</h1>
      <p>{t.intro}</p>
      <dl className="reply-invoice">
        <div><dt>{t.invoice}</dt><dd>{view.invoice_no}</dd></div>
        <div><dt>{t.date}</dt><dd>{view.invoice_date}</dd></div>
        <div><dt>{t.taxable}</dt><dd>{rupees(view.taxable)}</dd></div>
        <div><dt>{t.tax}</dt><dd>{rupees(view.tax)}</dd></div>
      </dl>
      <fieldset className="reply-answers" disabled={busy}>
        <legend className="visually-hidden">{t.send}</legend>
        <label><input type="radio" name="answer" checked={answer === "FILED"} onChange={() => setAnswer("FILED")} />{t.filed}</label>
        <label><input type="radio" name="answer" checked={answer === "WILL_FILE"} onChange={() => setAnswer("WILL_FILE")} />{t.willFile}</label>
        {answer === "WILL_FILE" && <label className="reply-date">{t.by}<input type="date" min={iso(today)} max={iso(last)} value={by} onChange={e => setBy(e.target.value)} required /></label>}
        <label><input type="radio" name="answer" checked={answer === "NOT_OURS"} onChange={() => setAnswer("NOT_OURS")} />{t.notOurs}</label>
      </fieldset>
      <button type="button" className="primary" disabled={!answer || busy || (answer === "WILL_FILE" && !by)} onClick={send}>{t.send}</button>
      <p role="status" aria-live="polite">{sent ? `✓ ${t.thanks[sent]} ${t.change}` : ""}</p>
      {error && <p className="reply-error" role="alert">{t.errors[error]}</p>}
      <p className="reply-note">{t.privacy}</p>
    </>}
  </main>;
}
