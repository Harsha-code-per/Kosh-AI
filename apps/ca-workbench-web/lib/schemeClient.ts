import type { Client } from "./mock.ts";
import type { SchemeForm } from "./schemeProfile.ts";
import { SCHEME_STATES } from "./schemesText.ts";

const entities = new Map([
  ["proprietorship", "proprietorship"],
  ["partnership", "partnership"],
  ["private limited", "pvt_ltd"],
]);

export function clientToForm({ gstin, constitution, filing }: Pick<Client, "gstin" | "constitution" | "filing">): {
  form: SchemeForm;
  filled: (keyof SchemeForm)[];
} {
  const form: SchemeForm = {};
  if (gstin.length === 15) {
    const state = SCHEME_STATES.find(([code]) => code === gstin.slice(0, 2));
    if (state) form.state = state[1][0];
  }

  const entity = entities.get(constitution.trim().toLowerCase());
  if (entity) form.entity = entity;

  if (gstin.length === 15 && /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(gstin)
    && (filing === "Monthly" || filing === "QRMP")) {
    form.gstScheme = "regular";
  }

  return { form, filled: Object.keys(form) as (keyof SchemeForm)[] };
}
