import test from "node:test";
import assert from "node:assert/strict";
import { clientQueue, scopedHeaders, setClientScope, workLine } from "./clientScope.ts";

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

test("the CA's queue puts the client with the most waiting first and says what waits", () => {
  const quiet = { name: "quiet", work: { bills: 4, to_check: 0, not_in_2b: 0, to_approve: 0, last_bill: "2026-12-16T10:00:00Z" } };
  const busy = { name: "busy", work: { bills: 10, to_check: 3, not_in_2b: 2, to_approve: 1, last_bill: "2026-12-15T10:00:00Z" } };
  const fresh = { name: "fresh", work: { bills: 0, to_check: 0, not_in_2b: 0, to_approve: 0, last_bill: null } };
  assert.deepEqual(clientQueue([fresh, quiet, busy]).map(c => c.name), ["busy", "quiet", "fresh"]);
  assert.equal(workLine(busy.work), "10 bills received, 1 to approve in Tally, 3 to check, 2 not settled with 2B");
  assert.equal(workLine(quiet.work), "4 bills received, nothing waiting");
  assert.equal(workLine(fresh.work), "No bills yet");
});
