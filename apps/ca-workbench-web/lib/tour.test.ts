import assert from "node:assert/strict";
import test from "node:test";
import { canOpen } from "./access.ts";
import { NAV_GROUPS } from "./sidebar.ts";
import { tourFor } from "./tour.ts";

const pages = new Set(NAV_GROUPS.flatMap(group => group.items.map(item => item.href)));

test("every tour step points at a sidebar page the role can open, in every language", () => {
  for (const role of ["OWNER", "CA"]) for (const lang of ["en", "hi", "kn"] as const) {
    const steps = tourFor(role, lang);
    assert.ok(steps.length >= 6, `${role} ${lang}`);
    for (const step of steps) if (step.href) assert.ok(pages.has(step.href) && canOpen(role === "OWNER" ? "OWNER" : "CA", step.href), `${role} ${step.href}`);
  }
  assert.equal(tourFor("OWNER", "hi").length, tourFor("OWNER", "en").length);
  assert.equal(tourFor("OWNER", "kn").length, tourFor("OWNER", "en").length);
});

test("the owner tour states the WhatsApp test-number limit", () => {
  for (const lang of ["en", "hi", "kn"] as const) assert.match(tourFor("OWNER", lang)[0].body, /Meta/);
});
