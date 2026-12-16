# Importing your own GST data

Open **Import your data** at `/import`, choose the return month, enter the buyer GSTIN, and add both files. Use **Use sample files** to load synthetic November 2026 data. A successful reconciliation opens **GSTR-2B match** at `/reconcile`. **Vendor risk scorecard** at `/vendors` starts on **Demo data** and offers **My data** when a run is available in the current session.

## Supported files

- **GSTR-2B** needs the detailed B2B invoice JSON. Supported paths are `data.docdata.b2b`, `data.b2b`, `docdata.b2b`, and `b2b`. Summary-only downloads need to be replaced with the detailed export. A detailed empty B2B array is valid.
- **Purchase register** needs a text CSV export. Use Excel, Tally, Busy, Zoho or the original register app to export an `.xlsx` file as CSV. CSV, TSV and exports that use semicolon or pipe separators are supported as `.csv` or `.txt`. Quoted cells can contain delimiters, quotes and newlines. The importer looks for recognizable headers in the first 12 nonblank records and offers column mapping when required columns are missing.
- The register needs supplier GSTIN, invoice number, taxable value, and either a total tax column or at least one GST component column. Invoice date, supplier name and place of supply are optional. A mapped total tax column takes precedence. For component columns, an empty cell contributes zero. Blank records after the header and totals rows without a valid supplier GSTIN are counted as skipped.
- Both files can be UTF-8 (with or without BOM) or UTF-16 LE/BE with a BOM. Use the file picker or drop a file into its upload area.

## Matching assumptions

- Valid buyer metadata from the JSON can prefill empty form fields. When the JSON has a valid buyer GSTIN or period that conflicts with the selected values, correct the selection or choose the relevant file. Dates formatted as ISO or Indian day-first dates are recognized. Purchase dates outside the selected period are warnings and the invoices are still compared.
- GSTINs are checked and uppercased. Rows with invalid GSTINs, missing usable invoice numbers, invalid amounts, negative tax or non-positive taxable amounts are excluded. Exact duplicate purchase keys use the first valid row. Zero-tax purchase rows are included and flagged for review.
- Amounts use integer paise and accept up to two decimal places. Indian and Western digit grouping, the rupee symbol, negative parentheses, and accounting suffixes are recognized. `Dr` is positive and `Cr` is negative. Tax means IGST + CGST + SGST/UTGST. Ensure any register total tax column excludes cess. GSTR-2B cess is parsed separately and excluded from reconciliation. Invoice-level values take precedence per field over item sums. Missing component values contribute zero.
- Prefer a two-digit place-of-supply code. Numeric prefixes such as `27-Maharashtra` are converted to their code. Other values are passed as uppercase text. A blank value lets the reconciliation engine compare amounts without requiring a place-of-supply match.
- **Tax heads.** When a matched 2B invoice splits its tax, the engine checks the head as well as the total. Supplier state (first two digits of the GSTIN) equal to the place of supply means CGST + SGST; anything else means IGST. A wrong head, or a split that differs from yours by more than ₹1 a head, shows as a difference with its reason, and the credit moves to deferred. SEZ, deemed export and bonded invoices are not judged by the state rule. A register with only a total tax column is still checked against the rule using the 2B split. If a register has a total and a split that don't add up, only the total is used.
- **Credit and debit notes** are read from the 2B `cdnr` section and matched only against notes in the register. A credit note in 2B always reduces eligible credit by the amount the supplier reported, even when it is not in the register. One that is only in the register is listed but not deducted until the supplier reports it. A debit note adds credit once it matches.
- **Notes in the register** are found from a type column (`Note type`, `Document type`), read from the supplier's side. A Tally `Voucher type` column is read from the buyer's side, so a *Debit Note* voucher (a purchase return) is the supplier's credit note. A row with negative taxable value and tax is a credit note.
- **Amendments** (`b2ba`, `cdnra`) replace the original record before matching, by supplier and original number. When the original is not in the same 2B it was reported in an earlier month: the amended record is still used, and the page says that only the difference counts if the credit was already claimed.
- ISD and import sections are skipped. Ignored section counts use nested invoice/note counts where available and otherwise count section entries. Reverse-charge and ITC-availability values do not change server matching or ITC totals. Review ineligible invoices separately.
- Older API versions supply statuses and ITC totals. Matched 2B values, reasons and 2B-only items appear when the API provides them.

## Limits and privacy

- Each file is limited to 10 MiB and 5,000 candidate invoices. Invalid candidate rows count toward the invoice limit. Monetary amounts are bounded to about ₹9 billion per field so totals remain exact as integer paise.
- Original files are read in the browser. The reconcile endpoint receives normalized supplier GSTINs, invoice numbers, taxable values, tax (with its IGST, CGST, SGST and cess split when the file has one), invoice type and place of supply, along with the buyer GSTIN and period. The endpoint runs the comparison without persisting the files or invoice rows. The current API records a reconciliation audit event with the period and row count.
- Results are tied to the current sign-in in tab session storage. If they exceed an estimated 2 MiB or the storage write fails, the app keeps the latest run in memory and shows a refresh warning. Results and the chase list export locally as UTF-8 CSV with a BOM. Copying a reminder prepares text only.
- If you ask Ask Kosh about a run, the existing assistant endpoint receives the screen facts, including the totals and top supplier shown in the results. Asking from the uploaded-data vendor view can send vendor risk summaries.

## Items to verify against real exports

- The GST portal layout varies. Check these wrappers, amount and item keys, section counters, empty periods, ITC flags and place-of-supply fields against a real detailed portal download before relying on the workflow.
- Register headers and date formats vary by accounting app and version. Check the preview, map unfamiliar columns, and compare subtotals before running. Legacy encodings and Excel serial dates need conversion during export.
- The sample is synthetic. It contains 40 purchases with 33 exact matches, one near match, two differences, four missing invoices and three only in 2B. One B2B invoice is flagged as ITC unavailable, and one credit note (₹36 tax) that is not in the register reduces eligible credit.
