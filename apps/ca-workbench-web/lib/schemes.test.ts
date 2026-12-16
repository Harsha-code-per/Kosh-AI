import assert from "node:assert/strict";
import test from "node:test";
import { CATALOG } from "./schemes/catalog.ts";
import { matchSchemes, missingFields } from "./schemes/match.ts";
import type { BusinessProfile, Rule, Tri } from "./schemes/types.ts";
import { SCHEMES } from "./schemesText.ts";

function rule(field: Rule["field"], op: Rule["op"], value?: unknown): Rule {
  return { field, op, value, label: ["Test", "जाँच", "ಪರೀಕ್ಷೆ"] };
}

function scheme(id: string, ...rules: Rule[]) {
  return { ...CATALOG[0], id, rules };
}

const age = rule("ownerAge", "gte", 18);
const loan = rule("needsLoan", "truthy");
const state = rule("stateCode", "eq", "29");
const turnover = rule("annualTurnoverPaise", "lte", 9007199254740993n);
const cases: [Rule, BusinessProfile, BusinessProfile, BusinessProfile][] = [
  [state, { stateCode: "29" }, { stateCode: "27" }, { stateCode: " " }],
  [rule("sector", "in", ["artisan", "services"]), { sector: "services" }, { sector: "trading" }, {}],
  [turnover, { annualTurnoverPaise: 9007199254740993n }, { annualTurnoverPaise: 9007199254740994n }, { annualTurnoverPaise: -1n }],
  [age, { ownerAge: 18 }, { ownerAge: 17 }, { ownerAge: NaN }],
  [loan, { needsLoan: true }, { needsLoan: false }, {}],
];

for (const [condition, yes, no, invalid] of cases) {
  test(condition.op + " partitions rules and determines verdict", () => {
    const entry = scheme("test", condition);
    for (const [profile, verdict] of [[yes, "likely"], [no, "unlikely"], [{}, "check"], [invalid, "check"]] as const) {
      assert.deepEqual(matchSchemes(profile, [entry]), [{
        scheme: entry, verdict,
        passed: verdict === "likely" ? [condition] : [],
        failed: verdict === "unlikely" ? [condition] : [],
        unknown: verdict === "check" ? [condition] : [],
      }]);
    }
  });
}

test("failure takes precedence over missing details", () => {
  const [result] = matchSchemes({ ownerAge: 16 }, [scheme("mixed", age, loan)]);
  assert.equal(result.verdict, "unlikely");
  assert.deepEqual(result.failed, [age]);
  assert.deepEqual(result.unknown, [loan]);
});

test("empty profile never excludes a scheme", () => {
  const results = matchSchemes({});
  assert.equal(results.length, CATALOG.length);
  assert.ok(results.every(m => m.verdict !== "unlikely"));
});

test("stable verdict order without mutating profile or catalog", () => {
  const profile = { ownerAge: 19, needsLoan: false };
  const catalog = [loan, state, age, state, age, loan].map((r, i) => scheme(String(i), r));
  const before = structuredClone({ profile, catalog });
  assert.deepEqual(matchSchemes(profile, catalog).map(m => m.scheme.id), ["2", "4", "1", "3", "0", "5"]);
  assert.deepEqual({ profile, catalog }, before);
});

test("prompts prioritise decisive fields and ignore failed schemes", () => {
  const catalog = [scheme("a", loan, loan), scheme("b", state, age), scheme("c", state, age),
    scheme("d", age, turnover), scheme("e", rule("employees", "gte", 2), turnover)];
  assert.deepEqual(missingFields({ employees: 0 }, catalog), ["needsLoan", "ownerAge", "stateCode", "annualTurnoverPaise"]);
  assert.deepEqual(missingFields({ needsLoan: false }, [catalog[0]]), []);
});

function translations(tuple: Tri) {
  assert.equal(tuple.length, 3);
  for (const text of tuple) assert.ok(typeof text === "string" && text.trim());
}

test("catalog identifiers, translations, links and verification status", () => {
  assert.ok(CATALOG.length >= 12);
  assert.equal(new Set(CATALOG.map(s => s.id)).size, CATALOG.length);
  for (const s of CATALOG) {
    assert.ok(s.id.trim() && s.sourceNote.trim());
    assert.equal(s.verified, false);
    assert.equal(s.lastVerified, null);
    assert.ok(s.steps.length >= 3 && s.steps.length <= 5);
    [s.name, s.summary, ...s.steps, ...s.rules.map(r => r.label)].forEach(translations);
    for (const url of [s.portalUrl, ...s.videos.map(v => v.url)]) assert.equal(new URL(url).protocol, "https:");
  }
  for (const strings of Object.values(SCHEMES)) {
    for (const text of Object.values(strings)) assert.ok(text.trim());
  }
});

test("an or-rule passes on either side, fails only when both fail", () => {
  const standUp = CATALOG.find(s => s.id === "stand-up-india")!;
  const verdict = (p: BusinessProfile) => matchSchemes(p, [standUp])[0].verdict;
  const base = { ownerAge: 30, needsLoan: true, yearsInBusiness: 0 };
  assert.equal(verdict({ ...base, ownerWoman: true }), "likely");
  assert.equal(verdict({ ...base, ownerScSt: true }), "likely");
  assert.equal(verdict({ ...base, ownerWoman: false, ownerScSt: false }), "unlikely");
  assert.equal(verdict({ ...base, ownerWoman: false }), "check");
});

// Five made-up clients from docs/data-from-cholan/test-clients.md. Each list holds only verdicts the official
// sources support; known rule gaps (44ADA for traders, PMEGP for existing units) are documented there, not asserted.
const L = 100n; // paise per rupee
const clients: { name: string; profile: BusinessProfile; likely: string[]; unlikely: string[] }[] = [
  {
    name: "kirana shop",
    profile: { entity: "proprietorship", sector: "trading", stateCode: "29", annualTurnoverPaise: 40_00_000n * L, employees: 2,
      yearsInBusiness: 8, udyamRegistered: true, gstScheme: "regular", ownerWoman: false, ownerScSt: false, ownerAge: 45, needsLoan: true },
    likely: ["mudra", "cgtmse", "gst-composition", "44ad", "treds", "zed"],
    unlikely: ["udyam", "stand-up-india", "pm-vishwakarma", "pm-svanidhi"],
  },
  {
    name: "small manufacturer",
    profile: { entity: "pvt_ltd", sector: "manufacturing", stateCode: "29", annualTurnoverPaise: 12_00_00_000n * L, employees: 25,
      yearsInBusiness: 6, udyamRegistered: true, gstScheme: "regular", ownerWoman: false, ownerScSt: false, ownerAge: 50, needsLoan: true },
    likely: ["cgtmse", "treds", "zed"],
    unlikely: ["udyam", "44ad", "44ada", "gst-composition", "pm-vishwakarma", "pm-svanidhi", "stand-up-india"],
  },
  {
    name: "44ADA freelancer",
    profile: { entity: "individual", sector: "services", stateCode: "29", annualTurnoverPaise: 30_00_000n * L, employees: 0,
      yearsInBusiness: 3, udyamRegistered: false, gstScheme: "unregistered", ownerWoman: false, ownerScSt: false, ownerAge: 29, needsLoan: false },
    likely: ["udyam", "44ada"],
    unlikely: ["mudra", "cgtmse", "pmegp", "pm-svanidhi", "pm-vishwakarma", "treds", "zed"],
  },
  {
    name: "street vendor",
    profile: { entity: "individual", sector: "street_vending", stateCode: "29", annualTurnoverPaise: 3_00_000n * L, employees: 0,
      yearsInBusiness: 4, udyamRegistered: false, gstScheme: "unregistered", ownerWoman: false, ownerScSt: false, ownerAge: 38, needsLoan: true },
    likely: ["pm-svanidhi", "udyam", "mudra"],
    unlikely: ["pm-vishwakarma", "cgtmse", "treds", "zed", "stand-up-india"],
  },
  {
    name: "woman-owned tailoring unit (new)",
    profile: { entity: "proprietorship", sector: "artisan", stateCode: "29", annualTurnoverPaise: 8_00_000n * L, employees: 3,
      yearsInBusiness: 0, udyamRegistered: false, gstScheme: "unregistered", ownerWoman: true, ownerScSt: false, ownerAge: 34, needsLoan: true },
    likely: ["stand-up-india", "pm-vishwakarma", "mudra", "udyam", "pmegp"],
    unlikely: ["pm-svanidhi", "cgtmse", "treds", "zed"],
  },
];

for (const c of clients) {
  test(`test client: ${c.name} sees the expected schemes`, () => {
    const verdicts = new Map(matchSchemes(c.profile).map(m => [m.scheme.id, m.verdict]));
    for (const id of c.likely) assert.equal(verdicts.get(id), "likely", `${id} should be likely`);
    for (const id of c.unlikely) assert.equal(verdicts.get(id), "unlikely", `${id} should be unlikely`);
  });
}
