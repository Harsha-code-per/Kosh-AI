"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AssistantFacts } from "./assistantFacts";
import type { Lang } from "./ownerText";

const PublishedFacts = createContext<AssistantFacts | null>(null);
const PublishFacts = createContext<(facts: AssistantFacts | null) => void>(() => {});
const Language = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({ lang: "en", setLang: () => {} });

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [facts, publish] = useState<AssistantFacts | null>(null);
  const [lang, setLanguage] = useState<Lang>("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("kw-lang");
      if (saved === "en" || saved === "hi" || saved === "kn") setLanguage(saved);
    } catch {}
  }, []);
  function setLang(next: Lang) {
    setLanguage(next);
    try { localStorage.setItem("kw-lang", next); } catch {}
  }
  return <Language.Provider value={{ lang, setLang }}><PublishFacts.Provider value={publish}>
    <PublishedFacts.Provider value={facts}>{children}</PublishedFacts.Provider>
  </PublishFacts.Provider></Language.Provider>;
}

export function useAssistantFacts(facts: AssistantFacts | null) {
  const publish = useContext(PublishFacts);
  useEffect(() => {
    publish(facts);
    return () => publish(null);
  }, [facts, publish]);
}

export const usePublishedFacts = () => useContext(PublishedFacts);
export const useWorkbenchLanguage = () => useContext(Language);
