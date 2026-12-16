import { EWB } from "./ewbText.ts";
import type { Lang } from "./ownerText.ts";

export type EwbDraft = {
  gstin: string;
  vehicle_no: string;
  distance_km: string;
  consignment_value: string;
  valid_until: string;
};

export function formatEwbValidity(validUntil: string, lang: Lang) {
  return new Date(validUntil).toLocaleString(`${lang}-IN`, {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium",
  });
}

export function whatsAppLink(phone: string, message: string): string | null {
  const number = phone.trim().replace(/[ ()-]/g, "");
  const recipient = /^[6-9]\d{9}$/.test(number) ? `91${number}` : number.replace(/^\+/, "");
  // Use the same international digit bounds as the supplier reminder API.
  if (!/^[1-9]\d{6,14}$/.test(recipient)) return null;
  if (!number.startsWith("+") && !/^91[6-9]\d{9}$/.test(recipient)) return null;
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}

export function driverWhatsAppLink(phone: string, draft: EwbDraft, lang: Lang): string | null {
  const t = EWB[lang];
  const message = [
    t.draftWarning,
    `${t.gstin}: ${draft.gstin}`,
    `${t.vehicle}: ${draft.vehicle_no}`,
    `${t.distance}: ${draft.distance_km}`,
    `${t.value}: ${draft.consignment_value}`,
    `${t.validUntil}: ${formatEwbValidity(draft.valid_until, lang)}`,
    "",
    t.ifHeld,
    `“${t.sayReview}”`,
    t.show,
  ].join("\n");
  return whatsAppLink(phone, message);
}
