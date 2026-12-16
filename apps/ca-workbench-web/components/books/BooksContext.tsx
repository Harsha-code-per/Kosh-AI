"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { booksApi, type Conversion, type EntityType, type SavedBook, type SavedEntry } from "../../lib/booksApi";
import { bookToForm, defaultPeriod, formToBook, type BooksForm } from "../../lib/booksFlow";
import { booksStatus, readBooksWorkspace, writeBooksWorkspace, type BooksWorkspace } from "../../lib/booksWorkspace";
import { getToken, tallySignOutEvent } from "../../lib/tallyFlow";

function blankForm(): BooksForm {
  return { name: "My books", entity_type: "business", ...defaultPeriod(new Date()), opening: {}, closing: {}, entries: [] };
}

interface SavedPanel {
  entries: SavedEntry[];
  includeVoid: boolean;
  reasons: Record<string, string>;
  closeReview: boolean;
  company: string;
  acceptTallyReview: boolean;
  staged: { batch_id: string; what: string; status: string }[];
  nextBook?: SavedBook;
}

const blankSavedPanel: SavedPanel = {
  entries: [], includeVoid: false, reasons: {}, closeReview: false, company: "", acceptTallyReview: false, staged: [],
};

function useBooksState() {
  const path = usePathname();
  const [token, setToken] = useState<string>();
  const [form, setForm] = useState(blankForm);
  const [active, setActive] = useState<SavedBook>();
  const [report, setReport] = useState<BooksWorkspace["report"]>();
  const [savedPanel, setSavedPanel] = useState(blankSavedPanel);
  const [savedList, setSavedList] = useState<SavedBook[]>();
  const listRequest = useRef(0);
  const entriesRequest = useRef(0);
  const [csv, setCsv] = useState("");
  const [source, setSource] = useState("all");
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const status = useRef<HTMLDivElement>(null);
  const running = useRef(false);

  useEffect(() => {
    function sync() {
      const next = getToken();
      if (next === token) return;
      let saved;
      try { saved = readBooksWorkspace(sessionStorage, next); } catch {}
      setForm(saved?.form ?? blankForm());
      setActive(saved?.active);
      setReport(saved?.report);
      setSavedPanel(blankSavedPanel);
      setSavedList(undefined);
      setCsv(saved?.csv ?? "");
      setSource("all");
      setReviewed({});
      setNotice("");
      setToken(next);
    }
    sync();
    window.addEventListener("focus", sync);
    window.addEventListener(tallySignOutEvent, sync);
    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener(tallySignOutEvent, sync);
    };
  }, [path, token]);

  useEffect(() => {
    if (token === undefined || token !== getToken()) return;
    try { writeBooksWorkspace(sessionStorage, token, { form, active, report, csv }); } catch {}
  }, [token, form, active, report, csv]);

  async function run(action: () => Promise<string>) {
    if (running.current || token === undefined || token !== getToken()) return;
    running.current = true;
    setBusy(true);
    setNotice("");
    try { setNotice(await action()); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Could not complete this request. Try again."); }
    finally {
      running.current = false;
      setBusy(false);
      requestAnimationFrame(() => status.current?.focus());
    }
  }

  function replaceReport(result?: Conversion, entity = form.entity_type) {
    if (token !== getToken()) return;
    setReport(result ? { result, entity, convertedAt: Date.now() } : undefined);
    setSource("all");
    setReviewed({});
  }

  function open(book: SavedBook, keepEntries = false) {
    if (token !== getToken()) return;
    setActive(book);
    setForm(bookToForm({ ...book, entries: keepEntries ? form.entries : [] }));
    setCsv("");
  }

  function reset() {
    setForm(blankForm());
    setActive(undefined);
    setSavedPanel(blankSavedPanel);
    replaceReport();
    setCsv("");
    setNotice("Fresh notebook ready.");
  }

  async function convert() {
    const book = formToBook(form);
    if (book.entries.length > 1000) throw new Error("Try at most 1,000 notebook lines in the demo.");
    replaceReport(await booksApi.convert(book), book.entity_type);
  }

  return { token, form, setForm, active, setActive, open, report, replaceReport, csv, setCsv, source, setSource,
    reviewed, setReviewed, busy, notice, status, run, reset, convert, savedPanel, setSavedPanel, savedList, setSavedList,
    listRequest, entriesRequest };
}

const BooksContext = createContext<ReturnType<typeof useBooksState> | null>(null);

export function useBooks() {
  const books = useContext(BooksContext);
  if (!books) throw new Error("BooksProvider is required");
  return books;
}

export function BooksProvider({ children }: { children: ReactNode }) {
  const books = useBooksState();
  return <BooksContext.Provider value={books}>{children}</BooksContext.Provider>;
}

export function BooksStatus() {
  const { active, busy, form, notice, report, status } = useBooks();
  const path = usePathname();
  return <>
    <div className="books-status">
      <span role="status">{booksStatus(form.entries.length, report?.convertedAt)}</span>
      {!active && (path === "/books" || (path !== "/books/saved" && report)) && <BooksConvert />}
    </div>
    <div ref={status} tabIndex={-1} role="status" aria-live="polite" className="tally-notice">{busy ? "Working..." : notice}</div>
  </>;
}

export function BooksConvert() {
  const { busy, convert, run, token } = useBooks();
  const router = useRouter();
  return <button className="primary" disabled={busy || token === undefined} onClick={() => void run(async () => {
    await convert();
    if (window.location.pathname === "/books" && getToken() === token) router.push("/books/summary");
    return "Your books are ready. Check the results and questions.";
  })}>Make my proper books</button>;
}

export function BooksHeading({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">YOUR EVERYDAY BOOKS</p><h1>{title}</h1>{children}</div>{actions}</div>;
}
