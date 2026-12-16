import { decimalPaise } from "../money.ts";
import { parseNoticeDate, validGstin } from "../notices/extract.ts";
import { amountPaise, gstinOf, invoiceKey, MAX_INVOICES, parsed, placeOfSupply, sumTax, validInvoiceNo, validPeriod, type NoteKind, type Parsed } from "./shared.ts";

const aliases = {
  supplierGstin: ["gstin", "gstinuin", "partygstin", "suppliergstin", "gstno", "gstnumber"],
  invoice: ["invoiceno", "invoicenumber", "billno", "billnumber", "voucherno", "refno", "supplierinvoiceno", "supplierinvoicenumber"],
  date: ["date", "invoicedate", "billdate", "voucherdate", "supplierinvoicedate"],
  name: ["partyname", "suppliername", "vendorname", "party", "supplier", "name", "particulars"],
  taxable: ["taxablevalue", "taxableamount", "taxable", "basicamount", "assessablevalue", "value"],
  cgst: ["cgst", "cgstamount", "centraltax"],
  sgst: ["sgst", "utgst", "sgstutgst", "sgstamount", "utgstamount", "statetax"],
  igst: ["igst", "igstamount", "integratedtax"],
  totalTax: ["totaltax", "tax", "taxamount", "gstamount", "totalgst", "totalgstamount"],
  pos: ["pos", "placeofsupply", "placeofsupplycode", "statecode"],
  noteType: ["vouchertype", "vchtype", "documenttype", "doctype", "notetype", "invoicetype"],
  hsn: ["hsn", "hsnsac", "hsncode", "hsnsaccode", "sac", "saccode"],
  ledger: ["ledger", "ledgername", "purchaseledger", "expenseledger", "expensehead", "description", "itemdescription"],
  reverseCharge: ["reversecharge", "reversechargeapplicable", "rcm", "rcmapplicable", "isrcm"],
  itcEligible: ["itceligible", "itceligibility", "eligibleitc", "itcclaimable", "eligibleforitc"],
};
export type MappingKey = keyof typeof aliases;
export type Mapping = Partial<Record<MappingKey, number>>;
export const mappingKeys = Object.keys(aliases) as MappingKey[];
export type PurchaseCsv = Parsed & {
  needsMapping?: { headers: string[]; suggested: Mapping; applyMapping: (mapping: Mapping) => Parsed };
};

/** Tally names a voucher from the buyer's side: goods returned to a supplier are the buyer's debit note and the supplier's credit note. */
function noteKind(value: string, header: string): NoteKind | undefined {
  const kind = /^(c|cn|cdn|crn|credit note\b.*)$/i.test(value) ? "C" : /^(d|dn|dbn|debit note\b.*)$/i.test(value) ? "D" : undefined;
  return kind && /^(voucher|vch)/i.test(header.trim()) ? (kind === "C" ? "D" : "C") : kind;
}

/** A negative row is a return, so it reads as a credit note with positive amounts. */
const unsigned = (paise: number | undefined, negative: boolean) => paise === undefined ? undefined : negative ? (paise > 0 ? undefined : Math.abs(paise)) : paise;

const yesNo = (value: string) => /^(y|yes|true|1|eligible)$/i.test(value) ? true : /^(n|no|false|0|ineligible|not eligible|blocked)$/i.test(value) ? false : undefined;

function* records(text: string, delimiter: string) {
  let cells: string[] = [], cell = "", line = 1, start = 1, quoted = false, closed = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else {
        cell += char;
        if (char === "\n" || (char === "\r" && text[i + 1] !== "\n")) line++;
      }
    } else if (char === delimiter || char === "\r" || char === "\n") {
      cells.push(cell.trim()); cell = ""; closed = false;
      if (char === delimiter) continue;
      if (char === "\r" && text[i + 1] === "\n") i++;
      yield { cells, line: start };
      cells = []; start = ++line;
    } else if (char === '"' && !closed && !cell.trim()) {
      quoted = true; cell = "";
    } else if (!closed || char.trim()) {
      if (closed || char === '"') throw new Error(String(line));
      cell += char;
    }
  }
  if (quoted) throw new Error(String(start));
  cells.push(cell.trim());
  if (cell || cells.length > 1 || closed) yield { cells, line: start };
}

function autoMapping(headers: string[]): Mapping {
  const normalized = headers.map(header => header.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const mapping: Mapping = {};
  for (const key of mappingKeys) {
    const column = aliases[key].map(alias => normalized.indexOf(alias)).find(index => index >= 0);
    if (column !== undefined) mapping[key] = column;
  }
  return mapping;
}

function complete(mapping: Mapping) {
  return mapping.supplierGstin !== undefined && mapping.invoice !== undefined && mapping.taxable !== undefined &&
    [mapping.totalTax, mapping.cgst, mapping.sgst, mapping.igst].some(index => index !== undefined);
}

function detect(text: string) {
  let choice: { delimiter: string; line: number; headers: string[]; suggested: Mapping; score: number } | undefined;
  for (const delimiter of [",", "\t", ";", "|"]) {
    let inspected = 0;
    try {
      for (const { cells: headers, line } of records(text, delimiter)) {
        if (!headers.some(Boolean)) continue;
        const suggested = autoMapping(headers);
        const score = Number(complete(suggested)) * 1000 + Object.keys(suggested).length * 10 + Number(headers.length > 1);
        if (!choice || score > choice.score || (score === choice.score && line < choice.line)) {
          choice = { delimiter, line, headers, suggested, score };
        }
        if (++inspected === 12 || complete(suggested)) break;
      }
    } catch { /* Another delimiter may parse the header. */ }
  }
  return choice;
}

export function parsePurchaseCsv(text: string, period?: string): PurchaseCsv {
  const input = text.replace(/^\uFEFF/, "");
  if (!input.trim()) return { ...parsed(), error: "emptyFile" };
  if (/[\u0000\uFFFD]/.test(input)) return { ...parsed(), error: "badCsv" };
  const choice = detect(input);
  if (!choice) return { ...parsed(), error: "badCsv" };
  const { delimiter, line: headerLine, headers, suggested } = choice;
  const applyMapping = (mapping: Mapping): Parsed => {
    const out = parsed();
    const indices = Object.values(mapping);
    if (!complete(mapping) || new Set(indices).size !== indices.length ||
      indices.some(index => !Number.isInteger(index) || index < 0 || index >= headers.length)) return { ...out, error: "badMapping" };
    const seen = new Set<string>();
    let count = 0;
    try {
      for (const { cells, line } of records(input, delimiter)) {
        if (line <= headerLine) continue;
        if (!cells.some(Boolean)) { out.skipped++; continue; }
        const value = (key: MappingKey) => cells[mapping[key] ?? -1] ?? "";
        const row = String(line);
        const gstin = gstinOf(value("supplierGstin"));
        if (!validGstin(gstin) && cells.some(cell => /^(grand\s+)?total:?$/i.test(cell))) { out.skipped++; continue; }
        if (++count > MAX_INVOICES) return { ...out, error: "rowLimit" };
        if (cells.length !== headers.length) { out.issues.push({ row, code: "columns" }); out.skipped++; continue; }
        const invNo = value("invoice");
        const signed = amountPaise(value("taxable")), negative = signed !== undefined && signed < 0;
        const taxablePaise = unsigned(signed, negative);
        const part = (key: "igst" | "cgst" | "sgst") => value(key) ? unsigned(amountPaise(value(key)), negative) : 0;
        const [igst, cgst, sgst] = [part("igst"), part("cgst"), part("sgst")];
        const split = igst !== undefined && cgst !== undefined && sgst !== undefined ? sumTax([igst, cgst, sgst].map(decimalPaise)) : undefined;
        const taxPaise = mapping.totalTax !== undefined ? unsigned(amountPaise(value("totalTax")), negative) : split;
        const kind = noteKind(value("noteType"), headers[mapping.noteType ?? -1] ?? "") ?? (negative ? "C" : undefined);
        // A split that does not add up to the stated total is not trusted; the total still is.
        const heads = split !== undefined && split === taxPaise ? { igst: igst!, cgst: cgst!, sgst: sgst! } : undefined;
        const validSupplier = validGstin(gstin);
        const validNumber = validInvoiceNo(invNo);
        const key = invoiceKey(gstin, invNo, kind);
        if (!validSupplier) out.issues.push({ row, code: "gstin" });
        if (!validNumber) out.issues.push({ row, code: "invoice" });
        if (taxablePaise === undefined || taxablePaise <= 0 || taxPaise === undefined || taxPaise < 0) {
          out.issues.push({ row, code: "amount" }); out.skipped++; continue;
        }
        if (taxPaise === 0) out.issues.push({ row, code: "zeroTax" });
        if (seen.has(key)) { out.issues.push({ row, code: "duplicate" }); out.skipped++; continue; }
        if (!validSupplier || !validNumber) { out.skipped++; continue; }
        seen.add(key);
        const date = parseNoticeDate(value("date"));
        if (value("date") && !date) out.issues.push({ row, code: "date" });
        if (outsidePeriod(date, period)) out.issues.push({ row, code: "outside" });
        out.invoices.push({ gstin, invNo, date, row, taxablePaise, taxPaise, heads, ...(kind && { kind }),
          ...(value("hsn") && { hsn: value("hsn").slice(0, 20) }), ...(value("ledger") && { ledger: value("ledger").slice(0, 120) }),
          ...(yesNo(value("reverseCharge")) && { reverseCharge: true }), ...(yesNo(value("itcEligible")) !== undefined && { itcAvailable: yesNo(value("itcEligible")) }),
          pos: placeOfSupply(value("pos")), name: value("name") || undefined });
      }
    } catch (error) {
      out.issues.push({ row: (error as Error).message, code: "record" });
      return { ...out, error: "badCsv" };
    }
    return out;
  };
  return complete(suggested) ? applyMapping(suggested) : { ...parsed(), needsMapping: { headers, suggested, applyMapping } };
}

export function outsidePeriod(date?: string, period?: string) {
  return !!date && !!period && validPeriod(period) && date.slice(0, 7) !== `${period.slice(2)}-${period.slice(0, 2)}`;
}
