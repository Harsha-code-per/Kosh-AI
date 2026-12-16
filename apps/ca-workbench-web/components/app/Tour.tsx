"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "../../lib/ownerText";
import { TOUR_KEY, TOUR_UI, tourFor } from "../../lib/tour";

type Place = { left: number; top: number } | null;

/** A first-visit guided tour: each step opens its page and points at its menu entry. Replay from the sidebar. */
export function Tour({ role, lang, slim }: { role: string | undefined; lang: Lang; slim: boolean }) {
  const router = useRouter(), id = useId(), ui = TOUR_UI[lang];
  const steps = tourFor(role, lang);
  const [step, setStep] = useState<number | null>(null);
  const [place, setPlace] = useState<Place>(null);
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {  // first visit only; automated browsers (tests) never get it unasked
    if (!role || navigator.webdriver) return;
    try { if (!localStorage.getItem(TOUR_KEY)) setStep(0); } catch {}
  }, [role]);

  const current = step === null ? undefined : steps[step];
  useEffect(() => {
    if (!current) return;
    if (current.href) router.push(current.href);
    let target: HTMLElement | null = null;
    const find = () => {
      target?.classList.remove("tour-target");
      target = current.href ? document.querySelector<HTMLElement>(`#app-sidebar a.side-link[href="${current.href}"]`) : null;
      const box = target?.getClientRects().length ? target.getBoundingClientRect() : null;
      if (!box || !target) return setPlace(null);
      target.classList.add("tour-target");
      target.scrollIntoView({ block: "nearest" });
      setPlace({ left: Math.round(box.right + 16), top: Math.max(12, Math.min(Math.round(box.top - 24), window.innerHeight - 280)) });
    };
    const timer = setTimeout(find, 250);  // let the new page and the sidebar settle first
    next.current?.focus();
    return () => { clearTimeout(timer); target?.classList.remove("tour-target"); };
  }, [current, router]);

  function finish() {
    try { localStorage.setItem(TOUR_KEY, "1"); } catch {}
    setStep(null);
  }

  return <>
    <button type="button" className="side-link side-action" onClick={() => setStep(0)} data-tip={slim ? ui.start : undefined} aria-haspopup="dialog">
      <svg className="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>
      <span className="side-label">{ui.start}</span></button>
    {current && step !== null && <section className="tour-card" role="dialog" aria-modal="false" aria-labelledby={`${id}-t`} aria-describedby={`${id}-b`} lang={lang}
      style={place ?? undefined} data-floating={place ? "true" : undefined} onKeyDown={event => { if (event.key === "Escape") finish(); }}>
      <p className="tour-count">{step + 1} {ui.of} {steps.length}</p>
      <h2 id={`${id}-t`}>{current.title}</h2>
      <p id={`${id}-b`}>{current.body}</p>
      <div className="tour-dots" aria-hidden="true">{steps.map((_, i) => <span key={i} data-on={i === step || undefined} />)}</div>
      <div className="tour-actions">
        <button type="button" className="tour-skip" onClick={finish}>{ui.skip}</button>
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)}>{ui.back}</button>}
        <button type="button" ref={next} className="tour-next" onClick={() => (step + 1 < steps.length ? setStep(step + 1) : finish())}>
          {step + 1 < steps.length ? ui.next : ui.done}</button>
      </div>
    </section>}
  </>;
}
