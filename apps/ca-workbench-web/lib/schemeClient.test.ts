import assert from "node:assert/strict";
import { test } from "node:test";
import { clientToForm } from "./schemeClient.ts";
import { toProfile } from "./schemeProfile.ts";

const client = { gstin: "29ABCDE1234F1Z5", constitution: "Proprietorship", filing: "QRMP" } as const;

test("maps GSTIN prefixes to Scheme Finder states", () => {
  assert.equal(clientToForm(client).form.state, "Karnataka");
  assert.equal(clientToForm({ ...client, gstin: "27ABCDE1234F1Z5" }).form.state, "Maharashtra");
  assert.equal(clientToForm({ ...client, gstin: "99ABCDE1234F1Z5" }).form.state, undefined);
  assert.deepEqual(clientToForm({ ...client, gstin: "29ABCDE1234F1Z" }), {
    form: { entity: "proprietorship" }, filled: ["entity"],
  });
});

test("maps recognized constitutions regardless of case or outer whitespace", () => {
  for (const [constitution, entity] of [
    [" Proprietorship ", "proprietorship"], ["PARTNERSHIP", "partnership"], ["private Limited", "pvt_ltd"],
  ]) {
    assert.deepEqual(clientToForm({ ...client, gstin: "", constitution }), { form: { entity }, filled: ["entity"] });
  }
  assert.deepEqual(clientToForm({ ...client, gstin: "", constitution: "Unknown" }), { form: {}, filled: [] });
});

test("uses a valid-looking GSTIN for regular filings", () => {
  assert.equal(clientToForm({ ...client, filing: "Monthly" }).form.gstScheme, "regular");
  assert.deepEqual(clientToForm({ ...client, gstin: "29!!!!!!!!!!!!!", constitution: "Unknown" }), {
    form: { state: "Karnataka" }, filled: ["state"],
  });
});

test("reports exactly the client-supplied fields and produces a usable profile", () => {
  const { form, filled } = clientToForm(client);
  assert.deepEqual(form, { state: "Karnataka", entity: "proprietorship", gstScheme: "regular" });
  assert.deepEqual([...filled].sort(), ["entity", "gstScheme", "state"]);
  assert.deepEqual(toProfile(form), { stateCode: "29", entity: "proprietorship", gstScheme: "regular" });
});
