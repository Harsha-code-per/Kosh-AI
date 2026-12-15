import { CATALOG } from "./catalog.ts";
import type { BusinessProfile, Rule, Scheme, SchemeMatch } from "./types.ts";

const rank = { likely: 0, check: 1, unlikely: 2 };

function evaluate(profile: BusinessProfile, rule: Rule): boolean | undefined {
  const first = evaluateOne(profile, rule);
  if (!rule.or || first === true) return first;
  const second = evaluate(profile, rule.or);
  return second === true ? true : first === false && second === false ? false : undefined;
}

function evaluateOne(profile: BusinessProfile, { field, op, value }: Rule) {
  const actual = profile?.[field];
  if (actual == null) return undefined;
  switch (field) {
    case "annualTurnoverPaise":
      if (typeof actual !== "bigint" || actual < 0n) return undefined;
      break;
    case "ownerAge":
    case "employees":
    case "yearsInBusiness":
      if (typeof actual !== "number" || !Number.isFinite(actual) || actual < 0) return undefined;
      break;
    case "stateCode":
    case "entity":
    case "sector":
    case "gstScheme":
      if (typeof actual !== "string" || !actual.trim()) return undefined;
      break;
    default:
      if (typeof actual !== "boolean") return undefined;
  }

  switch (op) {
    case "truthy": return Boolean(actual);
    case "eq": return actual === value;
    case "in": return Array.isArray(value) ? value.includes(actual) : undefined;
    case "lte":
    case "gte":
      if (typeof actual === "bigint" && typeof value === "bigint") return op === "lte" ? actual <= value : actual >= value;
      if (typeof actual === "number" && typeof value === "number") return op === "lte" ? actual <= value : actual >= value;
      return undefined;
  }
}

export function matchSchemes(profile: BusinessProfile, catalog: readonly Scheme[] = CATALOG): SchemeMatch[] {
  return catalog.map((scheme): SchemeMatch => {
    const passed: Rule[] = [];
    const failed: Rule[] = [];
    const unknown: Rule[] = [];
    for (const rule of scheme.rules) {
      const result = evaluate(profile, rule);
      if (result === undefined) unknown.push(rule);
      else if (result) passed.push(rule);
      else failed.push(rule);
    }
    const verdict = failed.length ? "unlikely" : unknown.length ? "check" : "likely";
    return { scheme, verdict, passed, failed, unknown };
  }).sort((a, b) => rank[a.verdict] - rank[b.verdict]);
}

export function missingFields(profile: BusinessProfile, catalog: readonly Scheme[] = CATALOG) {
  const counts = new Map<keyof BusinessProfile, { decisive: number; total: number }>();
  for (const match of matchSchemes(profile, catalog)) {
    if (match.verdict !== "check") continue;
    const fields = new Set(match.unknown.map(rule => rule.field));
    for (const field of fields) {
      const count = counts.get(field) ?? { decisive: 0, total: 0 };
      if (fields.size === 1) count.decisive++;
      count.total++;
      counts.set(field, count);
    }
  }
  return [...counts].sort(([, a], [, b]) => b.decisive - a.decisive || b.total - a.total)
    .map(([field]) => field);
}
