import { parseNoticeDate, validGstin } from "../notices/extract.ts";
import { amountPaise, clean, gstinOf, MAX_AMOUNT_PAISE, MAX_INVOICES, parsed, placeOfSupply, sumTax, validInvoiceNo, type NoteKind, type Parsed } from "./shared.ts";

export type Gstr2b = Parsed & { ignored: Record<string, number>; period?: string; buyerGstin?: string };
const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value)
  ? value as Record<string, unknown> : {};
const components = ["igst", "cgst", "sgst"] as const;
const totals = ["txval", ...components, "cess"] as const;

/** Where each section keeps its records, their number, and the number an amendment replaces. */
const sections = {
  b2b: { records: "inv", number: ["inum"], original: undefined },
  b2ba: { records: "inv", number: ["inum"], original: "oinum" },
  cdnr: { records: "nt", number: ["ntnum", "nt_num"], original: undefined },
  cdnra: { records: "nt", number: ["ntnum", "nt_num"], original: "ontnum" },
} as const;
type Section = keyof typeof sections;

function sectionCount(entries: unknown[]) {
  return entries.reduce<number>((count, entry) => {
    const supplier = object(entry);
    const nested = [supplier.inv, supplier.nt].filter(Array.isArray);
    return count + (nested.length ? nested.reduce((sum, records) => sum + records.length, 0) : 1);
  }, 0);
}

export function parseGstr2b(text: string): Gstr2b {
  const out: Gstr2b = { ...parsed(), ignored: {} };
  if (!text.trim()) return { ...out, error: "emptyFile" };
  let root;
  try { root = object(JSON.parse(text.replace(/^\uFEFF/, ""))); } catch { return { ...out, error: "badJson" }; }
  const data = object(root.data);
  const wrappers = [object(data.docdata), data, object(root.docdata), root];
  const metadata = (key: string) => wrappers.map(wrapper => clean(wrapper[key])).find(Boolean);
  out.period = metadata("rtnprd");
  out.buyerGstin = gstinOf(metadata("gstin")) || undefined;
  const detailed = wrappers.find(wrapper => Array.isArray(wrapper.b2b));
  const ignored: [string, number][] = [];
  for (const wrapper of wrappers) for (const [key, entries] of Object.entries(wrapper)) {
    if (!(key in sections) && key !== "docsumm" && Array.isArray(entries) && entries.length && !ignored.some(([name]) => name === key)) {
      ignored.push([key, sectionCount(entries)]);
    }
  }
  out.ignored = Object.fromEntries(ignored);
  if (!detailed) return { ...out, error: "detailRequired" };

  let count = 0;
  const entries = (Object.keys(sections) as Section[]).flatMap(section => Array.isArray(detailed[section])
    ? (detailed[section] as unknown[]).map((entry, index) => ({ section, entry, index })) : []);
  for (const { section, entry, index: supplierIndex } of entries) {
    const { records, number, original } = sections[section];
    const note = records === "nt";
    const supplier = object(entry);
    const gstin = gstinOf(supplier.ctin);
    const validSupplier = validGstin(gstin);
    const name = clean(supplier.trdnm) || undefined;
    const supplierRow = `${section}[${supplierIndex + 1}]`;
    const list = supplier[records];
    if (!Array.isArray(list)) {
      if (++count > MAX_INVOICES) return { ...out, error: "rowLimit" };
      out.issues.push({ row: supplierRow, code: "record" });
      out.skipped++;
      continue;
    }
    for (const [index, record] of list.entries()) {
      if (++count > MAX_INVOICES) return { ...out, error: "rowLimit" };
      const row = `${supplierRow}.${records}[${index + 1}]`;
      const invoice = object(record);
      const invNo = number.map(key => clean(invoice[key])).find(Boolean) ?? "";
      const amends = original && clean(invoice[original]);
      const kind = note ? clean(invoice.typ || invoice.ntty).toUpperCase() : undefined;
      if ((note && kind !== "C" && kind !== "D") || (original && !validInvoiceNo(amends ?? ""))) {
        out.issues.push({ row, code: "record" });
        out.skipped++;
        continue;
      }
      const lines = Array.isArray(invoice.items) ? invoice.items : Array.isArray(invoice.itms) ? invoice.itms : [];
      const details = lines.map(line => object(object(line).itm_det ?? line));
      const amounts = Object.fromEntries(totals.map(key => {
        const values = details.map(line => line[key]);
        return [key, invoice[key] != null ? amountPaise(invoice[key]) :
          key === "txval" && !values.some(value => clean(value)) ? undefined : sumTax(values)];
      }));
      const taxablePaise = amounts.txval;
      const combinedTax = components.every(key => amounts[key] !== undefined && amounts[key] >= 0)
        ? components.reduce((sum, key) => sum + amounts[key]!, 0) : undefined;
      const cessPaise = amounts.cess;
      if (!validSupplier) out.issues.push({ row, code: "gstin" });
      if (!validInvoiceNo(invNo)) out.issues.push({ row, code: "invoice" });
      const validAmounts = taxablePaise !== undefined && (taxablePaise > 0 || (!!amends && taxablePaise === 0)) && combinedTax !== undefined &&
        combinedTax <= MAX_AMOUNT_PAISE && cessPaise !== undefined && cessPaise >= 0;
      if (!validAmounts) out.issues.push({ row, code: "amount" });
      if (!validSupplier || !validInvoiceNo(invNo) || !validAmounts) {
        out.skipped++;
        continue;
      }
      const date = parseNoticeDate(clean(invoice.dt));
      if (clean(invoice.dt) && !date) out.issues.push({ row, code: "date" });
      const itc = clean(invoice.itcavl).toUpperCase();
      out.invoices.push({ gstin, name, invNo, date, row, taxablePaise, taxPaise: combinedTax, cessPaise,
        pos: placeOfSupply(invoice.pos), heads: { igst: amounts.igst!, cgst: amounts.cgst!, sgst: amounts.sgst! }, invType: (note ? clean(invoice.suptyp) : clean(invoice.typ) || clean(invoice.inv_typ)).toUpperCase() || undefined,
        ...(note && { kind: kind as NoteKind }), ...(amends && { amends }),
        ...(clean(invoice.rsn) && { itcReason: clean(invoice.rsn).toUpperCase().slice(0, 10) }), ...(/^y/i.test(clean(invoice.rev)) && { reverseCharge: true }),
        itcAvailable: itc === "Y" ? true : itc === "N" ? false : undefined });
    }
  }
  return out;
}
