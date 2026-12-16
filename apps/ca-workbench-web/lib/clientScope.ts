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
