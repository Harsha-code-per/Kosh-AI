import { scope } from "./cache.ts";
import { ApiError, call } from "./tallyApi.ts";

export type WorkspaceKind = "import_run" | "notice" | "cash_scenario" | "msme_invoice";
export type WorkspaceData = Record<string, unknown>;
export type WorkspaceErrorKey = "signIn" | "tooLarge" | "limit" | "forbidden" | "offline" | "invalid";
type DocInfo = { doc_id: string; updated_at: string; size_bytes: number };
type Document = Omit<DocInfo, "size_bytes"> & { kind: WorkspaceKind; data: WorkspaceData };

export class WorkspaceError extends Error {
  readonly key: WorkspaceErrorKey;
  constructor(key: WorkspaceErrorKey) { super(key); this.key = key; }
}

export const scopeKey = (token: string) => `kosh-workspace:${scope(token)}:`;
export const MAX_WORKSPACE_JSON = 1_900_000;

export function workspaceApi(token: string, fetcher?: typeof fetch) {
  async function request<T>(kind: WorkspaceKind, id?: string, options?: Parameters<typeof call>[1]) {
    if (!token) throw new WorkspaceError("signIn");
    try {
      return await call<T>(`workspace/${kind}${id === undefined ? "" : "/" + encodeURIComponent(id)}`, { ...options, token }, fetcher);
    } catch (error) {
      if (error instanceof ApiError) {
        if (options?.method === undefined && id !== undefined && error.status === 404) return null;
        const keys: Partial<Record<number, WorkspaceErrorKey>> = {
          401: "signIn", 403: "forbidden", 409: "limit", 413: "tooLarge", 422: "invalid",
        };
        throw new WorkspaceError(keys[error.status] ?? "offline");
      }
      throw new WorkspaceError("offline");
    }
  }
  return {
    list: async (kind: WorkspaceKind) => (await request<{ docs: DocInfo[] }>(kind))!.docs,
    get: (kind: WorkspaceKind, id: string) => request<Document>(kind, id),
    put: async (kind: WorkspaceKind, id: string, data: WorkspaceData) => {
      const json = JSON.stringify({ data });
      const bytes = new TextEncoder().encode(json).length;
      if (json.length >= MAX_WORKSPACE_JSON || bytes >= MAX_WORKSPACE_JSON) throw new WorkspaceError("tooLarge");
      return (await request<DocInfo>(kind, id, { method: "PUT", body: { data }, keepalive: bytes < 64 * 1024 }))!;
    },
    remove: async (kind: WorkspaceKind, id: string) => { await request<void>(kind, id, { method: "DELETE" }); },
  };
}

export function workspaceJson(data: WorkspaceData | undefined) {
  return JSON.stringify(data, (_key, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
      : value);
}

export function workspaceHydration(tab: WorkspaceData | undefined, saved: WorkspaceData | undefined) {
  if (!saved) return "missing";
  if (!tab) return "restore";
  return workspaceJson(tab) === workspaceJson(saved) ? "same" : "conflict";
}

export function debouncedWriter<T>(write: (value: T) => Promise<void>, delay = 800) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { value: T } | undefined;
  let writing = Promise.resolve();

  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    pending = undefined;
  }

  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!pending) return writing;
    const { value } = pending;
    pending = undefined;
    writing = writing.catch(() => {}).then(() => write(value));
    return writing;
  }

  return {
    schedule(value: T) {
      cancel();
      pending = { value };
      timer = setTimeout(() => { void flush().catch(() => {}); }, delay);
    },
    flush,
    cancel,
  };
}
