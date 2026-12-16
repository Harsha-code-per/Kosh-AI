/** The client a CA is working in. While set, every API call carries X-Client-Tenant, so the server answers for that client. */
export type ClientScope = { id: string; name: string };
export const clientScopeKey = "kosh-client-scope";
export const clientScopeEvent = "kosh-client-scope";

export function clientScope(): ClientScope | null {
  try {
    const scope = JSON.parse(sessionStorage.getItem(clientScopeKey) ?? "null");
    return scope && typeof scope.id === "string" && typeof scope.name === "string" ? scope : null;
  } catch { return null; }
}

export function setClientScope(scope: ClientScope | null): void {
  try {
    if (scope) sessionStorage.setItem(clientScopeKey, JSON.stringify(scope)); else sessionStorage.removeItem(clientScopeKey);
  } catch { /* storage blocked: the CA stays in their own workspace */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(clientScopeEvent));
}

/** Sign-in and the firm's own link list always speak for the firm itself. */
export function scopedHeaders(path: string, headers: Record<string, string>): Record<string, string> {
  const scope = typeof window === "undefined" ? null : clientScope();
  return scope && !headers["X-Client-Tenant"] && !/^(auth|firm-clients)(\/|$)/.test(path) ? { ...headers, "X-Client-Tenant": scope.id } : headers;
}

export type ClientWork = { bills: number; to_check: number; not_in_2b: number; to_approve: number; last_bill: string | null };
const pending = (work?: ClientWork) => work ? work.to_check + work.to_approve + work.not_in_2b : 0;

/** The CA's queue: clients with the most waiting first, then whoever sent a bill most recently. */
export function clientQueue<T extends { work?: ClientWork }>(links: T[]): T[] {
  return [...links].sort((a, b) => pending(b.work) - pending(a.work) || (b.work?.last_bill ?? "").localeCompare(a.work?.last_bill ?? ""));
}

export function workLine(work?: ClientWork): string {
  if (!work) return "";
  if (!work.bills && !work.to_approve) return "No bills yet";
  const parts = [`${work.bills} bill${work.bills === 1 ? "" : "s"} received`];
  if (work.to_approve) parts.push(`${work.to_approve} to approve in Tally`);
  if (work.to_check) parts.push(`${work.to_check} to check`);
  if (work.not_in_2b) parts.push(`${work.not_in_2b} not settled with 2B`);
  if (!pending(work)) parts.push("nothing waiting");
  return parts.join(", ");
}
