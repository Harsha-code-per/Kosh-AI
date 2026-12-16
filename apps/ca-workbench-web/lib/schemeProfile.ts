import type { BusinessProfile } from "./schemes/types.ts";
import { SCHEME_STATES } from "./schemesText.ts";

export const profileOptions = {
  entity: ["proprietorship", "partnership", "llp", "pvt_ltd", "opc", "individual"],
  sector: ["manufacturing", "services", "trading", "agri_allied", "artisan", "street_vending"],
  gstScheme: ["regular", "composition", "unregistered"],
  yesNo: ["yes", "no"],
} as const;

function choice<T extends string>(value: string, options: readonly T[]) {
  return options.find(option => option === value);
}

function rupeesToPaise(value: string) {
  const amount = value.trim();
  if (!/^(?:(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?|\.\d{1,2})$/.test(amount)) return undefined;
  const [rupees, fraction = ""] = amount.replaceAll(",", "").split(".");
  // Allow up to 15 integer digits before constructing a BigInt.
  if (rupees.length > 15) return undefined;
  return BigInt((rupees || "0") + fraction.padEnd(2, "0"));
}

function nonnegativeNumber(value: string, whole: boolean) {
  const input = value.trim();
  if (!(whole ? /^\d+$/ : /^(?:\d+(?:\.\d+)?|\.\d+)$/).test(input)) return undefined;
  const number = Number(input);
  return Number.isSafeInteger(Math.trunc(number)) ? number : undefined;
}

function yesNo(value: string) {
  if (value === "yes") return true;
  if (value === "no") return false;
}

const parsers = {
  entity: (value: string) => choice(value, profileOptions.entity),
  sector: (value: string) => choice(value, profileOptions.sector),
  state: (value: string) => SCHEME_STATES.find(([, names]) => names[0] === value)?.[0],
  annualTurnover: rupeesToPaise,
  employees: (value: string) => nonnegativeNumber(value, true),
  yearsInBusiness: (value: string) => nonnegativeNumber(value, false),
  specifiedProfession: yesNo,
  udyamRegistered: yesNo,
  gstScheme: (value: string) => choice(value, profileOptions.gstScheme),
  ownerWoman: yesNo,
  ownerScSt: yesNo,
  ownerAge: (value: string) => nonnegativeNumber(value, true),
  needsLoan: yesNo,
};

type Field = keyof typeof parsers;
export type SchemeForm = Partial<Record<Field, string>>;

function validFields(form: unknown) {
  if (!form || typeof form !== "object") return [];
  return (Object.keys(parsers) as Field[]).flatMap(field => {
    const raw = (form as Partial<Record<Field, unknown>>)[field];
    if (typeof raw !== "string") return [];
    const value = parsers[field](raw);
    return value === undefined ? [] : [{ field, raw, value }];
  });
}

export function toProfile(form: SchemeForm): BusinessProfile {
  return Object.fromEntries(validFields(form).map(({ field, value }) => [
    field === "state" ? "stateCode" : field === "annualTurnover" ? "annualTurnoverPaise" : field, value,
  ]));
}

const storageKey = "kw-scheme-profile";

export function readSaved(storage?: Pick<Storage, "getItem">): SchemeForm {
  try {
    const raw = (storage ?? localStorage).getItem(storageKey);
    if (raw) return Object.fromEntries(validFields(JSON.parse(raw)).map(({ field, raw }) => [field, raw]));
  } catch {}
  return {};
}

export function writeSaved(form: SchemeForm, storage?: Pick<Storage, "setItem">) {
  try {
    const saved = Object.fromEntries(validFields(form).map(({ field, raw }) => [field, raw]));
    (storage ?? localStorage).setItem(storageKey, JSON.stringify(saved));
  } catch {}
}
