import test from "node:test";
import assert from "node:assert/strict";
import { askKosh } from "./assistantApi.ts";
import type { AssistantFacts } from "./assistantFacts.ts";

const facts: AssistantFacts = { topic: "Books", items: [{ key: "profit", label: "Profit", value: "1.02", unit: "INR" }] };
const answer = { answer: "Profit is ₹1.02.", used: ["profit"], source: "rules", grounded: true };
test("Ask Kosh sends only the contract fields over the authenticated workbench route", async () => {
  const result = await askKosh("What is my profit?", "kn", facts, "abc", async (url, options) => {
    assert.equal(url, "/api/v1/assistant/ask");
    assert.equal(options?.method, "POST");
    assert.deepEqual(options?.headers, { "Content-Type": "application/json", Authorization: "Bearer abc" });
    assert.deepEqual(JSON.parse(String(options?.body)), { question: "What is my profit?", locale: "kn", facts });
    assert.ok(options?.signal);
    return Response.json(answer);
  });
  assert.deepEqual(result, { result: answer });
});

test("Ask Kosh maps response errors, network errors and ungrounded answers", async () => {
  for (const [status, error] of [[401, "signIn"], [403, "forbidden"], [422, "invalid"], [429, "rateLimited"], [500, "unavailable"]] as const) {
    assert.deepEqual(await askKosh("Question", "en", facts, "abc", async () => new Response(null, { status })), { error });
  }
  assert.deepEqual(await askKosh("Question", "en", facts, "abc", async () => { throw new TypeError("Failed to fetch"); }), { error: "network" });
  assert.deepEqual(await askKosh("Question", "en", facts, "abc", async () => Response.json({ ...answer, grounded: false })), { error: "unavailable" });
  assert.deepEqual(await askKosh("Question", "en", facts, "", async () => { assert.fail("signed-out request"); }), { error: "signIn" });
});

test("Ask Kosh sets its 15 second timeout and distinguishes it from a network failure", async t => {
  const controller = new AbortController();
  t.mock.method(AbortSignal, "timeout", (delay: number) => {
    assert.equal(delay, 15_000);
    return controller.signal;
  });
  const response = await askKosh("Question", "hi", facts, "abc", async (_url, options) => {
    controller.abort();
    options?.signal?.throwIfAborted();
    return Response.json(answer);
  });
  assert.deepEqual(response, { error: "timeout" });
});

test("Ask Kosh works on pages without figures: it sends the page and accepts help sources", async () => {
  const helped = { answer: "From the Kosh AI help:\nApprovals is where you review entries.", used: [], source: "rules", sources: [{ title: "Tally approvals", page: "/tally/approvals" }], grounded: true };
  const result = await askKosh("What does this page do?", "en", null, "abc", async (_url, options) => {
    assert.deepEqual(JSON.parse(String(options?.body)), { question: "What does this page do?", locale: "en", page: "/tally/approvals" });
    return Response.json(helped);
  }, undefined, "/tally/approvals");
  assert.deepEqual(result, { result: helped });
  assert.deepEqual(await askKosh("Q", "en", null, "abc", async () => Response.json({ ...helped, sources: "nope" })), { error: "unavailable" });
});
