"use client";

import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { COMPLIANCE } from "../../lib/complianceText";

export default function Loading() {
  const { lang } = useWorkbenchLanguage();
  return <section className="compliance workspace-skeleton" lang={lang} role="status">
    <p>{COMPLIANCE[lang].loading}</p>
    <div className="skeleton-title" aria-hidden="true" />
    <div className="skeleton-panel" aria-hidden="true" />
  </section>;
}
