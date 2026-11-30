"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { EXPORT_TEXT } from "../../lib/exportText";

export function PrintButton() {
  const { lang } = useWorkbenchLanguage();
  return <button type="button" className="no-print" lang={lang} onClick={() => window.print()}>{EXPORT_TEXT[lang].print}</button>;
}

export function PrintMetadata({ source }: { source?: string }) {
  const { lang } = useWorkbenchLanguage();
  const [today, setToday] = useState<Date>();
  useEffect(() => {
    setToday(new Date());
    const refresh = () => flushSync(() => setToday(new Date()));
    window.addEventListener("beforeprint", refresh);
    return () => window.removeEventListener("beforeprint", refresh);
  }, []);

  return <p className="print-only print-meta" lang={lang}>
    {EXPORT_TEXT[lang].workspace}
    {today && <> · <time>{new Intl.DateTimeFormat(`${lang}-IN`, { dateStyle: "medium" }).format(today)}</time></>}
    {source && ` · ${source}`}
  </p>;
}

export function PrintFooter() {
  const { lang } = useWorkbenchLanguage();
  return <p className="print-only print-footer" lang={lang}>{EXPORT_TEXT[lang].footer}</p>;
}
