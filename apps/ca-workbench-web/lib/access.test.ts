import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { ACCESS, PUBLIC_PATHS, canOpen, homeFor, isPublic, roleOf } from "./access.ts";

/** Every page.tsx under app/, as the route it serves ("/clients/[id]" for dynamic segments). */
function routes(dir = "app", base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? routes(join(dir, entry.name), `${base}/${entry.name}`) : entry.name === "page.tsx" ? [base || "/"] : []);
}

test("every page is either public or given roles, so a new page cannot slip past the guard", () => {
  for (const route of routes()) assert.ok(isPublic(route) || Object.keys(ACCESS).some(prefix => route === prefix || route.startsWith(prefix + "/")), `${route} has no entry in lib/access.ts`);
});

test("the CA and the owner each land on their own home and cannot open the other's pages", () => {
  assert.equal(homeFor("CA"), "/clients");
  assert.equal(homeFor("CLERK"), "/clients");
  assert.equal(homeFor("OWNER"), "/owner");
  assert.ok(canOpen("CA", "/reconcile") && canOpen("CA", "/clients/ca-002") && canOpen("CLERK", "/books/ledgers"));
  assert.ok(!canOpen("OWNER", "/reconcile") && !canOpen("OWNER", "/clients") && !canOpen("OWNER", "/tally") && canOpen("OWNER", "/tally/connection"));
  assert.ok(canOpen("OWNER", "/owner/approve") && canOpen("OWNER", "/cash/forecast") && canOpen("OWNER", "/tally/approvals"));
  assert.ok(!canOpen("CA", "/owner") && !canOpen("CA", "/cash/discounting"));
  assert.ok(canOpen("CA", "/compliance/rules") && canOpen("CLERK", "/compliance/rules") && !canOpen("OWNER", "/compliance/rules"));
  for (const shared of ["/compliance/calendar", "/compliance/notices", "/audit", "/gst"]) assert.ok(canOpen("CA", shared) && canOpen("OWNER", shared), shared);
  for (const role of ["CA", "CLERK", "OWNER"] as const) assert.ok(canOpen(role, "/ewb"));
  assert.ok(canOpen("CA", "/clients/ca-002/ewb") && !canOpen("OWNER", "/clients/ca-002/ewb") && !canOpen(null, "/ewb"));
  assert.ok(canOpen("CA", "/account/client-links") && canOpen("OWNER", "/account/client-links"));
  assert.ok(!canOpen("CLERK", "/account/client-links") && !canOpen(null, "/account/client-links"));
});

test("the longest matching prefix decides, and trailing slashes do not change the answer", () => {
  assert.ok(!canOpen("OWNER", "/tally") && canOpen("OWNER", "/tally/approvals/"));
  assert.ok(!canOpen("CA", "/compliance/msme") && canOpen("CA", "/compliance/notices/"));
});

test("public pages are open to everyone and unknown pages to no one", () => {
  for (const path of PUBLIC_PATHS) assert.ok(isPublic(path) && canOpen(null, path), path);
  assert.ok(isPublic("/privacy/") && !isPublic("/privacy-extra"));
  assert.ok(isPublic("/reply/abc.def") && !isPublic("/reply") && !isPublic("/replyx/abc"));
  assert.ok(!canOpen("CA", "/nowhere") && !canOpen(null, "/clients"));
});

test("roles from older sessions or other user types map safely", () => {
  assert.equal(roleOf("CA"), "CA");
  assert.equal(roleOf("EMPLOYEE"), "OWNER");      // the business's own staff see the business side
  assert.equal(roleOf(""), null);
  assert.equal(roleOf(undefined), null);
  assert.equal(roleOf("ADMIN"), null);
});
