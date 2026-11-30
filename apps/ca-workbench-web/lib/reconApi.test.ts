import test from "node:test";
import assert from "node:assert/strict";
import { clients } from "./mock.ts";
import { compareInvoice, reconciliationBody, verifyReconciliation, type ReconRow } from "./reconApi.ts";

const client = clients[0];
const invoice = {
  ...client.invoices[0],
  status: "FUZZY" as const,
  register: { invoiceNumber: "INV-1", taxablePaise: 10001, taxPaise: 1801 },
  gstr2b: { invoiceNumber: "INW-1", taxablePaise: 10001, taxPaise: 1801 },
};

test("reconciliation sends decimal rupees and each source's invoice number, omitting missing 2B rows", () => {
  const missing = { ...invoice, register: { ...invoice.register, invoiceNumber: "INV-2" }, gstr2b: null };
  const record = { gstin: invoice.vendorGstin, inv_no: "INV-1", taxable: "100.01", tax: "18.01", pos: "" };
  assert.deepEqual(reconciliationBody({ ...client, invoices: [invoice, missing] }), {
    return_period: "102026",
    purchases: [record, { ...record, inv_no: "INV-2" }],
    gstr2b: [{ ...record, inv_no: "INW-1" }],
  });
});

test("reconciliation compares server status by supplier GSTIN and purchase invoice number", () => {
  const row: ReconRow = { gstin: invoice.vendorGstin, inv_no: "INV-1", status: "FUZZY" };
  const unrelated = [{ ...row, gstin: client.gstin, status: "MISMATCH" as const }, { ...row, inv_no: "INW-1" }];
  assert.deepEqual(compareInvoice(invoice, [...unrelated, row]), { status: "FUZZY", disagrees: false });
  assert.deepEqual(compareInvoice(invoice, [...unrelated, { ...row, status: "MISMATCH" }]), { status: "MISMATCH", disagrees: true });
  assert.deepEqual(compareInvoice(invoice, unrelated), { status: undefined, disagrees: false });
});

test("verification posts the request with a bearer token and returns statuses and ITC", async t => {
  const result = {
    rows: [{ gstin: invoice.vendorGstin, inv_no: invoice.register.invoiceNumber, status: "FUZZY" }],
    eligible_itc: 18.01, deferred_itc: "0.00",
  };
  const fetch = t.mock.method(globalThis, "fetch", async (url: Parameters<typeof globalThis.fetch>[0], init?: RequestInit) => {
    assert.equal(url, `/api/v1/gst/${client.gstin}/reconcile-2b`);
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer session-token");
    assert.equal(new Headers(init?.headers).get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(String(init?.body)), reconciliationBody(client));
    return Response.json(result);
  });
  assert.deepEqual(await verifyReconciliation(client), { error: "signInToVerify" });
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await verifyReconciliation(client, "session-token"), { result });
});

test("verification handles expired sessions, denied roles, network failures and malformed responses", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  assert.deepEqual(await verifyReconciliation(client, "token"), { error: "verificationUnavailable" });
  for (const [response, error] of [
    [new Response(null, { status: 401 }), "signInToVerify"],
    [new Response(null, { status: 403 }), "verificationForbidden"],
    [new Response(null, { status: 503 }), "verificationUnavailable"],
    [new Response("<html>"), "verificationUnavailable"],
    [Response.json({ rows: [], eligible_itc: null, deferred_itc: 0 }), "verificationUnavailable"],
    [Response.json({ rows: [{ inv_no: "INV-1", gstin: invoice.vendorGstin, status: "UNKNOWN" }], eligible_itc: 0, deferred_itc: 0 }), "verificationUnavailable"],
  ] as const) {
    fetch.mock.mockImplementation(async () => response);
    assert.deepEqual(await verifyReconciliation(client, "token"), { error });
  }
});
