import { scope } from "./cache.ts";
import type { Conversion, EntityType, SavedBook } from "./booksApi.ts";
import type { BooksForm } from "./booksFlow.ts";

export interface BooksWorkspace {
  form: BooksForm;
  active?: SavedBook;
  csv?: string;
  report?: { result: Conversion; entity: EntityType; convertedAt: number };
}

export const booksStoragePrefix = "kosh-books:";
export const savedBooksCachePrefix = "books:saved:";
const storageLimit = 1_000_000;
const draftKey = (token: string) => booksStoragePrefix + scope(token);

export function readBooksWorkspace(storage: Storage, token: string): BooksWorkspace | undefined {
  try {
    const raw = storage.getItem(draftKey(token));
    if (!raw || raw.length > storageLimit) return;
    const saved = JSON.parse(raw) as BooksWorkspace | null;
    if (Array.isArray(saved?.form?.entries)) return saved ?? undefined;
  } catch {}
}

export function writeBooksWorkspace(storage: Storage, token: string, workspace: BooksWorkspace): void {
  try {
    const key = draftKey(token);
    const complete = JSON.stringify(workspace);
    // shortcut: keep the draft alone when a large report would exceed the budget, revisit if larger reports need offline access.
    const raw = complete.length <= storageLimit ? complete : JSON.stringify({ ...workspace, report: undefined });
    if (raw.length <= storageLimit) storage.setItem(key, raw);
    else storage.removeItem(key);
  } catch {}
}

export function booksStatus(lines: number, convertedAt?: number): string {
  const status = convertedAt === undefined ? "Not converted yet"
    : `Converted at ${new Date(convertedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  return `Notebook: ${lines} ${lines === 1 ? "line" : "lines"} · ${status}`;
}

export function booksEmptyState(report: BooksWorkspace["report"]) {
  return report ? null : { message: "Your reports will appear here after you convert your notebook.", action: "Go to Notebook", href: "/books" };
}
