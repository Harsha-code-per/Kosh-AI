import test from "node:test";
import assert from "node:assert/strict";
import { scopedHeaders, setClientScope } from "./clientScope.ts";

test("while a CA works in a client, every call but sign-in and the firm's own links carries that client", () => {
  const store = new Map<string, string>();
  Object.assign(globalThis, {
    window: { dispatchEvent: () => true },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
  });
  assert.deepEqual(scopedHeaders("tally/batches", {}), {});
  setClientScope({ id: "client-1", name: "Client One" });
  assert.deepEqual(scopedHeaders("tally/batches", {}), { "X-Client-Tenant": "client-1" });
  assert.deepEqual(scopedHeaders("bills/received", { "X-Client-Tenant": "client-2" }), { "X-Client-Tenant": "client-2" });
  for (const path of ["auth/login", "firm-clients", "firm-clients/abc/accept"]) assert.deepEqual(scopedHeaders(path, {}), {});
  setClientScope(null);
  assert.deepEqual(scopedHeaders("tally/batches", {}), {});
  delete (globalThis as { window?: unknown }).window;
});
