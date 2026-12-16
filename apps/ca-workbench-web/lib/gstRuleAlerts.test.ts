import test from "node:test";
import assert from "node:assert/strict";
import { affectedClients, gstRuleChanges, ownerGstAlerts, ownerGstWhatsAppLink } from "./compliance/ruleAlerts.ts";
import { gstRuleAt } from "./compliance/rules.ts";
import { clients } from "./mock.ts";

test("bill and return dates select the previous or new version at each change", () => {
  assert.equal(gstRuleAt("rates", "2025-09-21")?.value.schedule, "previous");
  assert.equal(gstRuleAt("rates", "2025-09-22")?.value.schedule, "check-current");
  assert.equal(gstRuleAt("rates", "2025-09-23")?.effective_from, "2025-09-22");
  assert.equal(gstRuleAt("einvoice", "2025-03-31")?.value.minimumTurnoverCrore, 100);
  assert.deepEqual(gstRuleAt("einvoice", "2025-04-01")?.value, { minimumTurnoverCrore: 10, maximumAgeDays: 30 });
  assert.equal(gstRuleAt("einvoice", "2025-04-02")?.value.minimumTurnoverCrore, 10);
  assert.equal(gstRuleAt("returns", "2023-09-30")?.value.maximumYearsAfterDue, null);
  assert.equal(gstRuleAt("returns", "2023-10-01")?.value.maximumYearsAfterDue, 3);
  assert.equal(gstRuleAt("returns", "2023-10-02")?.value.maximumYearsAfterDue, 3);

  const changes = gstRuleChanges("2025-09-22");
  assert.deepEqual(changes.map(change => change.id), ["rates", "einvoice", "returns"]);
  for (const { id, date, source } of changes) {
    assert.match(source, /^https:\/\//);
    assert.equal(gstRuleAt(id, date)?.effective_to, null);
  }
  assert.deepEqual(gstRuleChanges("2023-09-30"), []);
});

test("client selection uses the actual filing record and keeps unknown impact visible", () => {
  const asOf = "2026-12-16";
  const overdue = clients.filter(client => !client.filed && client.deadline < asOf);
  const rest = clients.filter(client => !overdue.includes(client));
  assert.ok(overdue.length && rest.length);
  assert.deepEqual(affectedClients("returns", clients, asOf), { affected: overdue, possible: rest });
  // A return that is not due yet is not a reason to say the client is affected.
  const notDue = { ...overdue[0], deadline: "2026-12-20" };
  assert.deepEqual(affectedClients("returns", [notDue], asOf), { affected: [], possible: [notDue] });
  for (const id of ["rates", "einvoice"] as const) {
    assert.deepEqual(affectedClients(id, clients, asOf), { affected: [], possible: clients });
  }
  assert.deepEqual(affectedClients("returns", clients, "2023-09-30"), { affected: [], possible: [] });
});

test("each owner gets one localized message per change, with reasons and next steps", () => {
  const asOf = "2026-12-16";
  const english = ownerGstAlerts(undefined, "en", asOf);
  const hindi = ownerGstAlerts(undefined, "hi", asOf);
  const kannada = ownerGstAlerts(undefined, "kn", asOf);
  assert.equal(english.length, 3);
  assert.equal(new Set(english.map(alert => alert.id)).size, 3);
  assert.deepEqual(hindi.map(alert => alert.id), english.map(alert => alert.id));
  assert.deepEqual(kannada.map(alert => alert.id), english.map(alert => alert.id));
  for (const { message } of english) assert.match(message, /may affect you because/);
  for (const { message } of hindi) assert.match(message, /असर आप पर हो सकता है क्योंकि/);
  for (const { message } of kannada) assert.match(message, /ಅನ್ವಯಿಸಬಹುದು/);
  assert.match(english[0].message, /Check the current schedule/);
  assert.match(english[1].message, /annual turnover/);
  assert.match(english[2].message, /phased in later in 2025/);
});

test("an unfiled return is past the limit only after the three-year anniversary", () => {
  const unfiled = { filed: false, deadline: "2023-12-16" };
  const message = (date: string) => ownerGstAlerts(unfiled, "en", date).find(alert => alert.id.startsWith("returns/"))?.message ?? "";
  assert.match(message("2026-12-16"), /Check its due date/);
  assert.match(message("2026-12-17"), /unfiled return past the three-year limit/);
});

test("WhatsApp drafts use the selected client's existing message in each language", () => {
  const asOf = "2026-12-16";
  const client = { filed: false, deadline: "2023-12-15" };
  for (const lang of ["en", "hi", "kn"] as const) {
    const alerts = ownerGstAlerts(client, lang, asOf);
    for (const { id, date } of gstRuleChanges(asOf)) {
      const link = ownerGstWhatsAppLink(id, client, lang, "(98765) 43210", asOf);
      assert.ok(link);
      const url = new URL(link);
      assert.equal(url.origin + url.pathname, "https://wa.me/919876543210");
      assert.equal(url.searchParams.get("text"), alerts.find(alert => alert.id === `${id}/${date}`)?.message);
    }
  }
  assert.equal(ownerGstWhatsAppLink("returns", client, "en", "invalid", asOf), null);
});
