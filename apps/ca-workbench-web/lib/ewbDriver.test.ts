import assert from "node:assert/strict";
import test from "node:test";
import { driverWhatsAppLink } from "./ewbDriver.ts";
import { EWB } from "./ewbText.ts";

const draft = {
  gstin: "29ABCDE1234F1Z5",
  vehicle_no: "KA01AB1234",
  distance_km: "125.125",
  consignment_value: "65000.50",
  valid_until: "2026-12-16T05:30:00Z",
};

test("WhatsApp prefills the simulated draft and held-goods instructions in the driver's language", () => {
  for (const [lang, warning, held] of [
    ["en", "This is a simulated draft. It contains no government e-way bill number.", "If the consignment is held"],
    ["hi", "इसमें कोई सरकारी ई-वे बिल नंबर नहीं है।", "अगर माल रोका जाए"],
    ["kn", "ಇದರಲ್ಲಿ ಸರ್ಕಾರಿ ಇ-ವೇ ಬಿಲ್ ಸಂಖ್ಯೆ ಇಲ್ಲ.", "ಸರಕನ್ನು ತಡೆದರೆ"],
  ] as const) {
    const url = new URL(driverWhatsAppLink("9876543210", draft, lang)!);
    assert.equal(url.origin, "https://wa.me");
    assert.deepEqual([...url.searchParams.keys()], ["text"]);
    const message = url.searchParams.get("text")!;
    const t = EWB[lang];
    for (const line of [
      warning, `${t.gstin}: ${draft.gstin}`, `${t.vehicle}: ${draft.vehicle_no}`,
      `${t.distance}: ${draft.distance_km}`, `${t.value}: ${draft.consignment_value}`,
      t.validUntil, "11:00:00", held, `“${t.sayReview}”`, t.show,
    ]) assert.ok(message.includes(line), `${lang}: missing ${line}`);
  }
});

test("WhatsApp normalizes Indian and international numbers and rejects malformed destinations", () => {
  for (const [phone, recipient] of [
    [" 98765-43210 ", "919876543210"],
    ["+91 (98765) 43210", "919876543210"],
    ["919876543210", "919876543210"],
    ["+1 (202) 555-0123", "12025550123"],
  ]) assert.equal(new URL(driverWhatsAppLink(phone, draft, "en")!).pathname, `/${recipient}`);

  for (const phone of ["", "12345", "0123456789", "+0123456789", "++919876543210", "+1234567890123456",
    "abc9876543210", "9876543210 ext 2", "9876543210?text=other", "9876543210/other"]) {
    assert.equal(driverWhatsAppLink(phone, draft, "en"), null, phone);
  }
});
