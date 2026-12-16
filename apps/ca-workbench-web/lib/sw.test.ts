import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** Load public/sw.js against a stub worker scope and return its fetch handler. */
function fetchHandler() {
  const handlers: Record<string, (event: unknown) => void> = {};
  const self = { location: { origin: "https://kosh.example" }, addEventListener: (type: string, fn: (event: unknown) => void) => { handlers[type] = fn; } };
  new Function("self", "caches", "fetch", readFileSync("public/sw.js", "utf8"))(self, { match: async () => undefined, open: async () => ({ put: async () => {} }) }, () => Promise.reject(new Error("offline")));
  return (url: string, mode = "cors", method = "GET") => {
    let answered = false;
    handlers.fetch({ request: { url, mode, method }, respondWith: (reply: Promise<unknown>) => { answered = true; reply.catch(() => {}); } });  // a browser consumes the reply; so must the stub
    return answered;
  };
}

test("the service worker never answers API calls, so tenant data is never cached", () => {
  const handles = fetchHandler();
  assert.equal(handles("https://kosh.example/api/v1/books"), false);
  assert.equal(handles("https://kosh.example/api/v1/auth/login", "cors", "POST"), false);
  assert.equal(handles("https://kosh.example/api/v1/audit", "navigate"), false);
  assert.equal(handles("https://other.example/_next/static/a.js"), false);
});

test("pages fall back to the offline page and hashed static files are cached", () => {
  const handles = fetchHandler();
  assert.equal(handles("https://kosh.example/clients", "navigate"), true);
  assert.equal(handles("https://kosh.example/_next/static/chunks/app.js"), true);
  assert.equal(handles("https://kosh.example/icons/icon-192.png"), true);
  assert.equal(handles("https://kosh.example/media/signin-1.mp4"), false);
});
