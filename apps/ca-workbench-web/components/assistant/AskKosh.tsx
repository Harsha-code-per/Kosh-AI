"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { askKosh, type AskError, type AssistantAnswer } from "../../lib/assistantApi";
import { usePublishedFacts, useWorkbenchLanguage } from "../../lib/assistantContext";
import type { AssistantFact, AssistantFacts } from "../../lib/assistantFacts";
import { ASSISTANT } from "../../lib/assistantText";
import type { Lang } from "../../lib/ownerText";
import { currentSession } from "../../lib/session";
import { bestVoice, canSynthesize, recognitionConstructor, speechLanguage, speechText, speechUtterance, startRecognition, type recognitionError } from "../../lib/speech";
import "./assistant.css";

const preference = "kosh-assistant-read-aloud";

/** Speech bubble holding two ledger lines, with the Kosh mark's red dot: "ask about these figures". */
export function AskKoshIcon({ size = 22 }: { size?: number }) {
  return <svg className="ask-kosh-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 4.5h11.5A3.5 3.5 0 0 1 20 8v6a3.5 3.5 0 0 1-3.5 3.5H10l-4.2 3.2c-.5.4-1.3 0-1.3-.6v-2.7A3.5 3.5 0 0 1 1.5 14V8A3.5 3.5 0 0 1 5 4.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M6 9.5h7M6 13h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="19.5" cy="4.5" r="3.2" fill="#BC3A22" stroke="var(--ask-dot-ring, #F4EEE1)" strokeWidth="1.4" />
  </svg>;
}
const SendIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const MicIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const StopIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" /></svg>;
const CloseIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;

function topicLine(facts: AssistantFacts, lang: Lang) {
  const t = ASSISTANT[lang];
  const key = (Object.keys(ASSISTANT.en.topics) as (keyof typeof t.topics)[]).find(k => ASSISTANT.en.topics[k] === facts.topic);
  return t.topic.replace("{topic}", key ? t.topics[key] : facts.topic);
}

export function AskKosh() {
  const facts = usePublishedFacts(), { lang } = useWorkbenchLanguage(), t = ASSISTANT[lang];
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false), [autoRead, setAutoRead] = useState(false);
  const id = useId();
  useEffect(() => { try { setAutoRead(localStorage.getItem(preference) === "true"); } catch {} }, []);
  function toggleAutoRead(next: boolean) {
    setAutoRead(next);
    try { localStorage.setItem(preference, String(next)); } catch {}
  }
  function trapFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), a[href]");
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return <>
    <div className="ask-kosh-launch" lang={lang}><button type="button" aria-haspopup="dialog" aria-controls={id} onClick={() => {
      dialog.current?.showModal();
      setOpen(true);
    }}><AskKoshIcon /><span>{t.title}</span></button></div>
    <dialog className="ask-kosh" id={id} ref={dialog} lang={lang} aria-labelledby={`${id}-heading`} onClose={() => setOpen(false)} onKeyDown={trapFocus}>
      <header className="ask-kosh-heading">
        <span className="ask-kosh-badge"><AskKoshIcon size={24} /></span>
        <div className="ask-kosh-titles"><h2 id={`${id}-heading`}>{t.title}</h2><p className="ask-kosh-topic">{facts ? topicLine(facts, lang) : t.topicHelp}</p></div>
        <button type="button" className="ask-kosh-close" aria-label={t.close} title={t.close} onClick={() => dialog.current?.close()}><CloseIcon /></button>
      </header>
      {open && <AskContent key={lang + JSON.stringify(facts)} {...{ facts, lang, autoRead, toggleAutoRead }} />}
      <p className="ask-kosh-note">{t.footer}</p>
    </dialog>
  </>;
}

function AskContent({ facts, lang, autoRead, toggleAutoRead }: {
  facts: AssistantFacts | null; lang: Lang; autoRead: boolean; toggleAutoRead: (value: boolean) => void;
}) {
  const t = ASSISTANT[lang], id = useId(), page = usePathname();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const recorder = useRef<ReturnType<typeof startRecognition>>(undefined);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  const [asked, setAsked] = useState("");
  const [error, setError] = useState<AskError | ReturnType<typeof recognitionError> | "speechFailed" | null>(() => currentSession() ? null : "signIn");
  const [speaking, setSpeaking] = useState(false), [recording, setRecording] = useState(false), [asking, setAsking] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const micAvailable = !!recognitionConstructor(window), speechAvailable = canSynthesize(window);
  const canSpeak = speechAvailable && (lang === "en" || !!voice);
  const readOnArrival = useRef<(text: string) => void>(undefined);
  useEffect(() => { readOnArrival.current = autoRead ? speak : undefined; });
  useEffect(() => {
    if (!speechAvailable) return;
    const synthesis = window.speechSynthesis;
    const updateVoices = () => setVoice(bestVoice(synthesis.getVoices(), lang));
    updateVoices();
    synthesis.addEventListener("voiceschanged", updateVoices);
    return () => synthesis.removeEventListener("voiceschanged", updateVoices);
  }, [lang, speechAvailable]);
  useEffect(() => () => {
    request.current?.abort();
    recorder.current?.abort();
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);
  function stopSpeaking() {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }
  function speak(text: string) {
    stopSpeaking();
    const spoken = speechText(text);
    if (!canSpeak || !spoken) return;
    try {
      const next = speechUtterance(spoken, speechLanguage(lang));
      if (voice) next.voice = voice;
      utterance.current = next;
      next.onend = () => { if (utterance.current === next) { utterance.current = null; setSpeaking(false); } };
      next.onerror = () => { if (utterance.current === next) { utterance.current = null; setSpeaking(false); setError("speechFailed"); } };
      setSpeaking(true);
      window.speechSynthesis.speak(next);
    } catch { stopSpeaking(); setError("speechFailed"); }
  }
  function record() {
    if (recording) { recorder.current?.stop(); return; }
    stopSpeaking();
    setError(null);
    const previous = question;
    const finish = (text: string) => { recorder.current = undefined; setRecording(false); setQuestion(text.slice(0, 500)); };
    recorder.current = startRecognition(window, lang, {
      transcript: text => setQuestion(text.slice(0, 500)),
      finish,
      error: key => { finish(previous); setError(key); },
    });
    setRecording(!!recorder.current);
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void ask(question); }
  async function ask(raw: string) {
    const text = raw.trim();
    if (!text || recording || request.current) return;
    const token = currentSession()?.token;
    stopSpeaking();
    setAnswer(null);
    setAsked(text);
    if (!token) { setError("signIn"); return; }
    setError(null);
    setAsking(true);
    const controller = new AbortController();
    request.current = controller;
    const response = await askKosh(text, lang, facts, token, fetch, controller.signal, page);
    if (controller.signal.aborted) return;
    request.current = null;
    setAsking(false);
    if ("error" in response) setError(response.error);
    else {
      setAnswer(response.result);
      setQuestion("");
      readOnArrival.current?.(response.result.answer);
    }
  }
  if (error === "signIn") return <p className="ask-kosh-body" role="status">{t.signIn} <Link className="button-link" href="/signin">{t.signInLink}</Link></p>;

  const label = (item: AssistantFact) => t.labels[item.key as keyof typeof t.labels] ?? item.label;
  const used = (facts?.items ?? []).filter(item => answer?.used.includes(item.key)).map(label);
  const starters = facts
    ? [...facts.items.slice(0, 2).map(item => t.starter.replace("{label}", label(item))), t.starterPage]
    : [t.starterPage, t.starterAbout, t.starterPrivacy];
  const tap = (text: string) => { setQuestion(text); void ask(text); };   // one tap asks: no keyboard pops up over the answer on a phone
  return <>
    <div className="ask-kosh-body">
      {!asked && <div className="ask-kosh-starters" role="group" aria-label={t.starters}>
        <p className="ask-kosh-starters-title" aria-hidden="true">{t.starters}</p>
        {starters.map(text => <button key={text} type="button" disabled={asking || recording} onClick={() => tap(text)}><span>{text}</span><SendIcon /></button>)}
      </div>}
      {asked && <p className="ask-kosh-mine">{asked}</p>}
      <div role="status" aria-live="polite">
        {asking && <p className="ask-kosh-thinking"><span className="ask-kosh-dots" aria-hidden="true"><i /><i /><i /></span>{t.asking}</p>}
        {recording && <p className="ask-kosh-thinking">{t.listening}</p>}
        {error && <p className="ask-kosh-error">{t[error]}</p>}
      </div>
      <div aria-live="polite">
        {answer && <div className="ask-kosh-answer">
          <p>{answer.answer}</p>
          {!!used.length && <p className="ask-kosh-used"><strong>{t.used}</strong>{used.map(u => <span key={u}>{u}</span>)}</p>}
          {!!answer.sources?.length && <p className="ask-kosh-used"><strong>{t.fromHelp}</strong>{answer.sources.map(source => source.page && source.page !== page
            ? <Link key={source.title} href={source.page} onClick={() => document.querySelector<HTMLDialogElement>("dialog.ask-kosh")?.close()}>{source.title}</Link>
            : <span key={source.title}>{source.title}</span>)}</p>}
          {canSpeak && <button type="button" className="ask-kosh-listen" onClick={() => { setError(null); if (speaking) stopSpeaking(); else speak(answer.answer); }}>{speaking ? t.stop : t.listen}</button>}
        </div>}
      </div>
      {asked && !asking && <div className="ask-kosh-more" role="group" aria-label={t.starters}>
        {starters.filter(text => text !== asked).map(text => <button key={text} type="button" disabled={recording} onClick={() => tap(text)}>{text}</button>)}
      </div>}
    </div>
    <form className="ask-kosh-composer" onSubmit={submit}>
      <label htmlFor={id} className="sr-only">{t.question}</label>
      <input type="text" ref={input} id={id} value={question} maxLength={500} placeholder={t.question} autoComplete="off" readOnly={recording || asking} onChange={event => {
        stopSpeaking();
        setQuestion(event.target.value);
      }} />
      {micAvailable && <button type="button" className="ask-kosh-mic" data-recording={recording} aria-label={recording ? t.micStop : t.mic} title={recording ? t.micStop : t.mic} onClick={record} disabled={asking}>{recording ? <StopIcon /> : <MicIcon />}</button>}
      <button className="ask-kosh-send" type="submit" aria-label={t.send} title={t.send} disabled={!question.trim() || asking || recording}><SendIcon /></button>
    </form>
    <div className="ask-kosh-foot">
      <label className="ask-kosh-read">
        <input type="checkbox" role="switch" checked={autoRead} disabled={!canSpeak} onChange={event => {
          toggleAutoRead(event.target.checked);
          if (!event.target.checked) stopSpeaking();
        }} />
        {t.autoRead}
      </label>
      {!micAvailable && <p className="ask-kosh-help">{t.micUnsupported}</p>}
      {!canSpeak && <p className="ask-kosh-help">{speechAvailable ? t.noVoice : t.speechUnavailable}</p>}
    </div>
  </>;
}
