import test from "node:test";
import assert from "node:assert/strict";
import { readReply, REPLY_TEXT, sendReply } from "./supplierReply.ts";

const reply = (status: number, body: unknown = {}) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

test("the API's refusals become words the supplier can act on", async () => {
  assert.deepEqual(await readReply("x", reply(410)), { error: "expired" });
  assert.deepEqual(await readReply("x", reply(404)), { error: "invalid" });
  assert.deepEqual(await sendReply("x", "FILED", undefined, reply(429)), { error: "tooMany" });
  assert.deepEqual(await sendReply("x", "WILL_FILE", "2026-12-20", reply(422)), { error: "date" });
  assert.deepEqual(await readReply("x", (async () => { throw new Error("offline"); }) as typeof fetch), { error: "unavailable" });
});

test("a date is sent only with 'will file'", async () => {
  const bodies: unknown[] = [];
  const spy = (async (_: unknown, init?: RequestInit) => { bodies.push(JSON.parse(String(init?.body))); return new Response("{}"); }) as typeof fetch;
  await sendReply("x", "FILED", "2026-12-20", spy);
  await sendReply("x", "WILL_FILE", "2026-12-20", spy);
  assert.deepEqual(bodies, [{ answer: "FILED" }, { answer: "WILL_FILE", by: "2026-12-20" }]);
});

test("reply text has the same keys in every language", () => {
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(REPLY_TEXT[lang]).sort(), Object.keys(REPLY_TEXT.en).sort());
    assert.deepEqual(Object.keys(REPLY_TEXT[lang].errors).sort(), Object.keys(REPLY_TEXT.en.errors).sort());
  }
});
