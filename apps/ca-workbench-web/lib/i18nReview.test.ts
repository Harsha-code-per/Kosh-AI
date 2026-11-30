import test from "node:test";
import assert from "node:assert/strict";

const { mechanicalIssues } = await import(new URL("../../../scripts/export_i18n_review.mjs", import.meta.url).href);

test("review keys have non-empty translations, matching placeholders, and the expected scripts", () => {
  assert.deepEqual(mechanicalIssues(), []);
});

test("the review check reports missing text, repeated placeholders, and wrong scripts", () => {
  const issues = mechanicalIssues([{
    file: "example.ts",
    rows: [
      { key: "empty", en: "Name", hi: " ", kn: undefined },
      { key: "count", en: "{n} of {total}", hi: "{n} में से {n}", kn: "{total} ರಲ್ಲಿ {n}" },
      { key: "script", en: "Submit", hi: "ಸಲ್ಲಿಸಿ", kn: "जमा करें" },
      { key: "size", en: "24 kB", hi: "२४ kB", kn: "24 kB" },
      { key: "brand", en: "Kosh AI", hi: "Kosh AI", kn: "Kosh AI" },
    ],
  }]);
  assert.deepEqual(issues, [
    "example.ts / empty / hi has no non-empty text.",
    "example.ts / empty / kn has no non-empty text.",
    "example.ts / count / hi has placeholder(s) {n}, {n}, expected {n}, {total}.",
    "example.ts / script / hi contains no Devanagari letters.",
    "example.ts / script / kn contains no Kannada letters.",
  ]);
});
