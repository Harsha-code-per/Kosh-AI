"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "../../lib/tallyApi";
import { booksApi, type SavedBook } from "../../lib/booksApi";
import { formToBook, money } from "../../lib/booksFlow";
import { invalidate, peek, put, revalidate, scope } from "../../lib/cache";
import { savedBooksCachePrefix } from "../../lib/booksWorkspace";
import { getToken } from "../../lib/tallyFlow";
import { BooksHeading, useBooks } from "./BooksContext";

export function SavedBooks() {
  const { token } = useBooks();
  return <>
    <BooksHeading title="My books" />
    {token ? <ConnectedBooks key={token} token={token} /> : token === "" &&
      <p><Link href="/tally">Sign in on the Tally Assistant page to keep these books over time</Link></p>}
  </>;
}

function ConnectedBooks({ token }: { token: string }) {
  const { active, setActive, form, open: onOpen, replaceReport, report, busy, run,
    savedPanel, setSavedPanel, savedList, setSavedList, entriesRequest, listRequest } = useBooks();
  const listKey = savedBooksCachePrefix + scope(token);
  const books = savedList ?? peek<SavedBook[]>(listKey, Infinity);
  const { entries, includeVoid, reasons, closeReview, company, acceptTallyReview, staged, nextBook } = savedPanel;
  const [initialBook] = useState(() => ({ id: active?.book_id, includeVoid }));
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let live = true;
    const request = ++listRequest.current;
    const current = () => live && request === listRequest.current && getToken() === token;
    void revalidate(listKey, async () => {
      const result = await booksApi.list(token);
      if (!current()) throw new Error("Book list request superseded.");
      return result.books;
    }, value => { if (current()) setSavedList(value); }, Infinity).catch(error => {
      if (current()) setLoadError(error.message);
    });
    return () => { live = false; };
  }, [listKey, listRequest, setSavedList, token]);

  useEffect(() => {
    if (!initialBook.id) return;
    let live = true;
    const request = ++entriesRequest.current;
    const current = () => live && request === entriesRequest.current && getToken() === token;
    booksApi.entries(initialBook.id, token, initialBook.includeVoid).then(rows => {
      if (current()) setSavedPanel(panel => ({ ...panel, entries: rows.entries }));
    }).catch(error => { if (current()) setLoadError(error.message); });
    return () => { live = false; };
  }, [entriesRequest, initialBook, setSavedPanel, token]);

  function invalidateList() {
    ++listRequest.current;
    invalidate(listKey);
  }

  async function refreshList() {
    const request = ++listRequest.current;
    const result = await booksApi.list(token);
    if (request !== listRequest.current || getToken() !== token) return;
    setSavedList(put(listKey, result.books));
    setLoadError("");
  }

  async function open(id: string, include = includeVoid) {
    ++entriesRequest.current;
    const [book, rows, response] = await Promise.all([
      booksApi.get(id, token), booksApi.entries(id, token, include), booksApi.report(id, token),
    ]);
    onOpen(book);
    replaceReport(response.report, book.entity_type);
    setSavedPanel(panel => ({ ...panel, entries: rows.entries, closeReview: false, staged: [], nextBook: undefined, reasons: {} }));
  }

  async function refreshReport(book: SavedBook) {
    ++entriesRequest.current;
    const [response, rows] = await Promise.all([
      booksApi.report(book.book_id, token), booksApi.entries(book.book_id, token, includeVoid),
    ]);
    replaceReport(response.report, book.entity_type);
    setSavedPanel(panel => ({ ...panel, entries: rows.entries }));
  }

  async function close(accept: boolean) {
    if (!active) return "Choose a book first.";
    if (form.entries.length) throw new Error("Add the new notebook lines to this book before closing, or remove them.");
    try {
      const response = await booksApi.close(active.book_id, accept, token);
      invalidateList();
      onOpen({ ...active, status: "CLOSED" });
      replaceReport(response.report, active.entity_type);
      setSavedPanel(panel => ({ ...panel, closeReview: false }));
      await refreshList();
      return "This period is closed. Its lines and figures are read-only.";
    } catch (error) {
      setSavedPanel(panel => ({ ...panel, closeReview: error instanceof ApiError && error.status === 409 }));
      throw error;
    }
  }
  return <section className="panel tally-step" id="my-books"><h2>My books - kept over time</h2><p>Signed in. You can add lines with your business account. Changing figures, voiding, closing, starting a period and staging for Tally require the owner or accountant role.</p><p aria-live="polite">{loadError}</p><button disabled={busy} onClick={() => void run(async () => { await refreshList(); return "Book list refreshed."; })}>Refresh my books</button>
    {!books && !loadError && <div className="workspace-skeleton books-saved-loading" role="status" aria-busy="true">
      <p>Loading your books…</p><div className="books-list-skeleton" aria-hidden="true" />
    </div>}
    <ul className="tally-list">{books?.map(b => <li key={b.book_id}><strong>{b.name}</strong> | {b.entity_type === "nonprofit" ? "Club or charity" : b.entity_type} | {b.period_start} to {b.period_end} <span className="chip neutral">{b.status === "CLOSED" ? "Closed - read-only" : "Open"}</span> <button disabled={busy} onClick={() => void run(async () => { await open(b.book_id); return "Book opened. The notebook is empty and ready for new lines; saved lines appear below."; })}>Open {b.name}</button></li>)}</ul>
    {!active && <button disabled={busy} onClick={() => void run(async () => {
      const { entries: lines, ...book } = formToBook(form);
      const created = await booksApi.create(book, token);
      invalidateList();
      setSavedList(previous => [created, ...(previous ?? books ?? [])]);
      onOpen(created, true);
      let message = "Book created with no notebook lines.";
      if (lines.length) {
        let added;
        try { added = await booksApi.add(created.book_id, lines, "", token); }
        catch (e) { throw new Error(`Book created, but its lines were not added: ${(e as Error).message}. Your lines remain in the notebook; use Add lines to retry.`); }
        invalidateList();
        onOpen(created);
        message = `Book saved: ${added.added} lines added. ${added.errors.join("; ")}`;
      }
      await Promise.all([refreshList(), open(created.book_id)]);
      return message;
    })}>Save these books</button>}
    {active && <><h3>{active.name} <span className="chip neutral">{active.status === "CLOSED" ? "Closed - read-only" : "Open"}</span></h3><p>Use the <Link href="/books">notebook and CSV editor</Link> for new lines. Use the opening and year-end fields there to change the figures, then save those changes below.</p>{report && <p><Link href="/books/summary">View report</Link></p>}<div className="tally-actions"><button disabled={busy} onClick={() => void run(async () => { await open(active.book_id); return "Saved book and report refreshed. Unsaved edits cleared."; })}>Reload saved report</button><button disabled={busy || active.status === "CLOSED" || !form.entries.length} onClick={() => void run(async () => { const lines = formToBook(form).entries; const r = await booksApi.add(active.book_id, lines, "", token); invalidateList(); onOpen(active); await Promise.all([refreshList(), open(active.book_id)]); return `${r.added} lines added. ${r.errors.join("; ")}`; })}>Add lines to this book</button><button disabled={busy || active.status === "CLOSED"} onClick={() => void run(async () => { const b = formToBook(form); const updated = await booksApi.setup(active.book_id, b.opening, b.closing, token); invalidateList(); setActive(updated); await Promise.all([refreshList(), refreshReport(updated)]); return "Opening and year-end figures saved."; })}>Change opening / year-end figures</button></div>
      <label className="tally-checkbox"><input type="checkbox" checked={includeVoid} disabled={busy} onChange={e => { const include = e.target.checked; void run(async () => { ++entriesRequest.current; const r = await booksApi.entries(active.book_id, token, include); setSavedPanel(panel => ({ ...panel, includeVoid: include, entries: r.entries })); return include ? "Showing active and voided lines." : "Showing active lines."; }); }} />Include voided lines - corrected records retained for history</label>
      <ul className="tally-list">{entries.map((e, i) => <li key={e.entry_id}><div className={(e.status === "VOID") ? "books-voided" : ""}>{e.date} | {e.description} | In {money(e.receipt || "0")} / Out {money(e.payment || "0")} | {e.mode} | {e.party}</div>{(e.status === "VOID") ? <p>Voided - removed from calculations. Reason: {e.void_reason}</p> : <form onSubmit={event => { event.preventDefault(); void run(async () => { await booksApi.void(active.book_id, e.entry_id, reasons[e.entry_id].trim(), token); invalidateList(); await Promise.all([refreshList(), refreshReport(active)]); return "Line voided; the original and reason stay in the history."; }); }}><label>Reason to void line {i + 1}<input required minLength={3} maxLength={200} disabled={busy || active.status === "CLOSED"} value={reasons[e.entry_id] || ""} onChange={event => { const reason = event.target.value; setSavedPanel(panel => ({ ...panel, reasons: { ...panel.reasons, [e.entry_id]: reason } })); }} /></label><button disabled={busy || active.status === "CLOSED" || (reasons[e.entry_id] || "").trim().length < 3}>Void line {i + 1}</button></form>}</li>)}</ul>
      <div className="tally-actions"><button disabled={busy || active.status === "CLOSED"} onClick={() => void run(() => close(false))}>Close this period</button>{closeReview && active.status === "OPEN" && <button disabled={busy} onClick={() => void run(() => close(true))}>Close anyway, I have reviewed the questions</button>}<button disabled={busy || active.status !== "CLOSED"} onClick={() => void run(async () => { const b = await booksApi.rollover(active.book_id, token); invalidateList(); setSavedPanel(panel => ({ ...panel, nextBook: b })); await refreshList(); return "Next period created with balances carried forward."; })}>Start next period</button></div>
      {nextBook && <p><a href="#my-books" onClick={e => { e.preventDefault(); void run(async () => { await open(nextBook.book_id); return "Next period opened."; }); }}>Open next period: {nextBook.period_start} to {nextBook.period_end}</a></p>}
      <form onSubmit={e => { e.preventDefault(); void run(async () => { const r = await booksApi.tally(active.book_id, company.trim(), acceptTallyReview, token); setSavedPanel(panel => ({ ...panel, staged: r.staged })); return r.note; }); }}><label>Company name exactly as shown in Tally<input required maxLength={120} value={company} disabled={busy} onChange={e => { const company = e.target.value; setSavedPanel(panel => ({ ...panel, company })); }} /></label><label className="tally-checkbox"><input type="checkbox" checked={acceptTallyReview} disabled={busy} onChange={e => { const acceptTallyReview = e.target.checked; setSavedPanel(panel => ({ ...panel, acceptTallyReview })); }} />I have reviewed any unclear lines and questions before sending</label><button disabled={busy || !company.trim()}>Send to Tally</button></form><p>Nothing reaches Tally until approved on the <Link href="/tally">Tally Assistant page</Link>.</p><ul>{staged.map(s => <li key={s.batch_id}>{s.what}: {s.status} | Batch {s.batch_id}</li>)}</ul>
    </>}
  </section>;
}
