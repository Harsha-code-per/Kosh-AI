"use client";
import Link from "next/link";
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
    <div className="ask-kosh-launch" lang={lang}><button className="primary" type="button" aria-haspopup="dialog" aria-controls={id} onClick={() => {
      dialog.current?.showModal();
      setOpen(true);
    }}>{t.title}</button></div>
    <dialog className="ask-kosh" id={id} ref={dialog} lang={lang} aria-labelledby={`${id}-heading`} onClose={() => setOpen(false)} onKeyDown={trapFocus}>
      <div className="ask-kosh-heading">
        <h2 id={`${id}-heading`}>{t.title}</h2>
        <button type="button" onClick={() => dialog.current?.close()}>{t.close}</button>
      </div>
      {open && <AskContent key={lang + JSON.stringify(facts)} {...{ facts, lang, autoRead, toggleAutoRead }} />}
      <p className="ask-kosh-note">{t.footer}</p>
    </dialog>
  </>;
}

function AskContent({ facts, lang, autoRead, toggleAutoRead }: {
  facts: AssistantFacts | null; lang: Lang; autoRead: boolean; toggleAutoRead: (value: boolean) => void;
}) {
  const t = ASSISTANT[lang], id = useId();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const recorder = useRef<ReturnType<typeof startRecognition>>(undefined);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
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
    if (!facts || !text || recording || request.current) return;
    const token = currentSession()?.token;
    stopSpeaking();
    setAnswer(null);
    if (!token) { setError("signIn"); return; }
    setError(null);
    setAsking(true);
    const controller = new AbortController();
    request.current = controller;
    const response = await askKosh(text, lang, facts, token, fetch, controller.signal);
    if (controller.signal.aborted) return;
    request.current = null;
    setAsking(false);
    if ("error" in response) setError(response.error);
    else {
      setAnswer(response.result);
      readOnArrival.current?.(response.result.answer);
    }
  }
  if (error === "signIn") return <p role="status">{t.signIn} <Link className="button-link" href="/signin">{t.signInLink}</Link></p>;
  if (!facts) return <p role="status">{t.noFacts}</p>;

  const topic = (Object.keys(ASSISTANT.en.topics) as (keyof typeof t.topics)[]).find(key => ASSISTANT.en.topics[key] === facts.topic);
  const label = (item: AssistantFact) => t.labels[item.key as keyof typeof t.labels] ?? item.label;
  const used = facts.items.filter(item => answer?.used.includes(item.key)).map(label);
  return <>
    <p className="ask-kosh-topic">{t.topic.replace("{topic}", topic ? t.topics[topic] : facts.topic)}</p>
    <div className="ask-kosh-actions ask-kosh-starters" role="group" aria-label={t.starters}>
      {facts.items.slice(0, 3).map(item => <button key={item.key} type="button" disabled={asking || recording} onClick={() => {
        const text = t.starter.replace("{label}", label(item));
        setQuestion(text);
        void ask(text);        // one tap asks: no keyboard pops up over the answer on a phone
      }}>{t.starter.replace("{label}", label(item))}</button>)}
    </div>
    <form onSubmit={submit}>
      <label htmlFor={id}>{t.question}</label>
      <input type="text" ref={input} id={id} value={question} maxLength={500} readOnly={recording || asking} onChange={event => {
        stopSpeaking();
        setQuestion(event.target.value);
      }} />
      <div className="ask-kosh-actions">
        {micAvailable && <button type="button" onClick={record} disabled={asking}>{recording ? t.micStop : t.mic}</button>}
        <button className="primary" type="submit" disabled={!question.trim() || asking || recording}>{t.send}</button>
      </div>
    </form>
    {!micAvailable && <p className="ask-kosh-help">{t.micUnsupported}</p>}
    <div role="status" aria-live="polite">
      {recording && <p>{t.listening}</p>}
      {asking && <p>{t.asking}</p>}
      {error && <p className="ask-kosh-error">{t[error]}</p>}
    </div>
    <div aria-live="polite">
      {answer && <div className="ask-kosh-answer">
        <p>{answer.answer}</p>
        {!!used.length && <p className="ask-kosh-help"><strong>{t.used}</strong> · {used.join(", ")}</p>}
      </div>}
    </div>
    {answer && canSpeak && <button type="button" onClick={() => { setError(null); if (speaking) stopSpeaking(); else speak(answer.answer); }}>{speaking ? t.stop : t.listen}</button>}
    <label className="ask-kosh-read">
      <input type="checkbox" checked={autoRead} disabled={!canSpeak} onChange={event => {
        toggleAutoRead(event.target.checked);
        if (!event.target.checked) stopSpeaking();
      }} />
      {t.autoRead}
    </label>
    {!canSpeak && <p className="ask-kosh-help">{speechAvailable ? t.noVoice : t.speechUnavailable}</p>}
  </>;
}
