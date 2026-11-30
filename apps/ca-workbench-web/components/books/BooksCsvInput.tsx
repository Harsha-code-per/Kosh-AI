"use client";

import { useState } from "react";
import { booksApi } from "../../lib/booksApi";
import { useBooks } from "./BooksContext";

export function BooksCsvInput() {
  const [error, setError] = useState("");
  const { active, busy, csv, setCsv, run, setForm } = useBooks();
  const disabled = busy || active?.status === "CLOSED";

  async function parse() {
    const result = await booksApi.parseCsv(csv);
    setForm(form => ({ ...form, entries: [...form.entries, ...result.entries] }));
    setCsv("");
    return `${result.entries.length} CSV lines loaded. ${result.errors.join("; ")}`;
  }

  return <>
    <p>Use date, description, receipt (money in), payment (money out), mode (cash/bank), party (who), hint (category) columns, and if they apply gst rate (the amount includes GST) and book value (an asset you sold). Up to 600,000 characters.</p>
    <label>Notebook CSV file<input type="file" accept=".csv,text/csv" disabled={disabled} onChange={async e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      setError("");
      try {
        if (!/\.csv$/i.test(file.name) || file.size > 600000) throw new Error("Choose a CSV file up to 600 KB.");
        setCsv(await file.text());
      } catch (e) { setError((e as Error).message); }
    }} /></label>
    <label>Paste CSV<textarea rows={5} maxLength={600000} value={csv} disabled={disabled} onChange={e => setCsv(e.target.value)} /></label>
    <p aria-live="polite">{error}</p>
    <button type="button" disabled={disabled || !csv.trim()} onClick={() => void run(parse)}>Read CSV into the notebook</button>
  </>;
}
