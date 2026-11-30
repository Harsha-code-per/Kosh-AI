/** Stale-while-revalidate helper: show the last answer instantly, then refresh it. Memory first, sessionStorage as a mirror so a reload is instant too.
 * Keys must include whatever makes the answer user-specific (use `scope(token)`); `invalidate(prefix)` after any write. */
type Entry = { t: number; v: unknown };
const memory = new Map<string, Entry>();
const PREFIX = "kosh-cache:";
const store = () => { try { return typeof sessionStorage === "undefined" ? undefined : sessionStorage; } catch { return undefined; } };

/** A short, non-reversible tag for a bearer token, so cached answers never cross users. */
export function scope(token: string): string {
  let h = 5381;
  for (let i = 0; i < token.length; i++) h = ((h << 5) + h + token.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function peek<T>(key: string, maxAgeMs = 5 * 60_000, now = Date.now()): T | undefined {
  let entry = memory.get(key);
  if (!entry) {
    try { const raw = store()?.getItem(PREFIX + key); if (raw) { entry = JSON.parse(raw) as Entry; memory.set(key, entry); } } catch {}
  }
  return entry && now - entry.t <= maxAgeMs ? (entry.v as T) : undefined;
}

export function put<T>(key: string, value: T, now = Date.now()): T {
  const entry = { t: now, v: value };
  memory.set(key, entry);
  try { store()?.setItem(PREFIX + key, JSON.stringify(entry)); } catch {}
  return value;
}

export function invalidate(prefix: string): void {
  for (const key of [...memory.keys()]) if (key.startsWith(prefix)) memory.delete(key);
  try {
    const s = store();
    if (s) for (let i = s.length - 1; i >= 0; i--) { const k = s.key(i); if (k?.startsWith(PREFIX + prefix)) s.removeItem(k); }
  } catch {}
}

/** Resolve with the cached value at once (when fresh enough) and keep it current: `onValue` fires with the cache, then again with the network answer. */
export async function revalidate<T>(key: string, load: () => Promise<T>, onValue: (value: T, fromCache: boolean) => void, maxAgeMs = 5 * 60_000): Promise<void> {
  const cached = peek<T>(key, maxAgeMs);
  if (cached !== undefined) onValue(cached, true);
  onValue(put(key, await load()), false);
}
