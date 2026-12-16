# GST returns: official-portal walkthrough notes

Scope: Form GSTR-1 (monthly and QRMP quarterly), Invoice Furnishing Facility (IFF) under QRMP, Form GSTR-3B (monthly and quarterly), Form GST CMP-08, and Form GSTR-4 (Annual Return). ITR-1 and ITR-4 are out of scope for issue #96; see [itr1-steps.md](itr1-steps.md) and [itr4-steps.md](itr4-steps.md).

Status: transcribed on 16 Dec 2026 from the official `tutorial.gst.gov.in` manuals, FAQs and offline-tool PDFs linked at the end. **Not yet checked on a logged-in live GST Portal** (no dummy GST account). `lib/filing/guides.ts` remains `verified: false` until that live check is done. Use dummy/test data only, blur personal data in any screenshot, and never enter a real PAN, Aadhaar number, OTP or taxpayer credentials or submit a real return.

Where an official manual only shows a popup, warning or error inside a screenshot and the surrounding text does not transcribe it, this note says **screenshot-only; exact text not transcribed** instead of guessing.

Path check for `apps/ca-workbench-web/lib/filing/guides.ts`: `Services > Returns > Returns Dashboard` matches the official manuals for GSTR-1/IFF, GSTR-3B and CMP-08. GSTR-4 uses `Services > Returns > Annual Return` (also reachable through the dashboard `Annual Return` link), which matches the existing guide path. No code change is needed for the menu paths.

## 1. Form GSTR-1: monthly and quarterly (M3)

**Who / when.** Normal and casual registered taxpayers (not composition taxpayers, ISD, TDS deductors or TCS collectors). Monthly due date: 11th of the succeeding month. Quarterly (QRMP) due date: 13th of the month succeeding the quarter. A nil GSTR-1 is still required. Details cannot be edited or deleted once GSTR-1 is filed.

### Online walkthrough

1. Log in at `www.gst.gov.in` and open `Services > Returns > Returns Dashboard` (the dashboard `Returns Dashboard` link also works).
2. On `File Returns`, select `Financial Year`, `Quarter` and `Period` (Month), then click `SEARCH`. A monthly filer picks the month; a QRMP filer uses GSTR-1 for the third month (M3) of the quarter. M1/M2 supplies are reported through IFF (section 2).
3. In the `GSTR1` tile click `PREPARE ONLINE` (or `PREPARE OFFLINE` for JSON upload). The page is titled `GSTR-1 – Details of outward supplies of goods or services`.
4. Click the relevant table tile and add records:
   - `4A, 4B, 4C, 6B, 6C - B2B Invoices`; `5A, 5B - B2C (Large) Invoices`; `6A - Exports Invoices`; `7- B2C Others`; `8A, 8B, 8C, 8D - Nil Rated Supplies`.
   - `9B - Credit / Debit Notes (Registered)` and `9B - Credit / Debit Notes (Unregistered)`; advances under `11A(1), 11A(2) - Tax Liability (Advances Received)` and `11B(1), 11B(2) - Adjustment of Advances`; amendments under the `9A`, `9C`, `10`, `11A`, `11B`, `14A` and `15A` tiles as applicable.
   - `12` HSN summary (from May 2025 it has separate `B2B Supplies` and `B2C Supplies` tabs), `13 - Documents Issued`, `14 Supplies made through ECO` and `Table 15 -Supplies U/s 9(5)` where applicable.
5. Inside a table, click `ADD RECORD` (for example B2B) or `ADD DETAILS` (for example B2C/Exports), then type the invoice/note details. For a B2B invoice, type `Receiver GSTIN/UIN`, `Invoice No.`, `Invoice Date` and `Total Invoice Value`; tick applicable boxes such as `Deemed Exports`, `SEZ Supplies with payment` or `SEZ supplies without payment`, `Supply attract Reverse Charge`, or the differential-rate checkbox. After the GSTIN/UIN is entered, `Receiver Name`, `POS` and `Supply Type` are auto-populated (POS is editable). Type line-level `Taxable Value` and `Cess`; tax is auto-calculated from taxable value and rate but can be edited, and `Cess` is not auto-populated. Click `SAVE`. The success message is `Request accepted successfully`; click `BACK`. Saved records normally show as `Processed`; records needing attention show under `Pending/Errored Records` / `Pending/Errored Invoices`, and saved records can be edited or deleted under `Actions`.
6. For an e-invoice filer, IRP e-invoice data is auto-populated into `4A, 4B, 4C, 6B, 6C`, `6A` and `9B` (registered/unregistered). The portal provides `DOWNLOAD DETAILS FROM E-INVOICES (EXCEL)` and `E-INVOICE DOWNLOAD HISTORY`. To change auto-populated e-invoice details, open the tile, click the edit icon under `Actions`, click `EDIT`, make the changes and click `SAVE` (the FAQ describes this as `EDIT > Change Details > SAVE` / `Save`). The manual notes that once an auto-populated e-invoice is edited, `Source`, `IRN` and `IRN Date` become blank. Regenerate the summary afterwards.
7. Complete the applicable summary tables. In `13 - Documents Issued`, enter document-series details. For the current May 2025 onwards Table 12, HSN must be selected from the drop-down (manual entry of the HSN code is not allowed on the portal; the separate older May'21–April'25 manual section allowed manual HSN entry if the code was not found in the drop-down, so do not apply that to current-period Table 12); Table 13 is mandatory when there is data in Tables 4, 5, 6, 7, 8, 9, 10, 14 or 15.
8. Click `Generate Summary` (the manual's button name; some FAQ text says `GENERATE GSTR1 SUMMARY`, and the Returns Offline Tool manual says `Generate GSTR-1 Summary`). Refresh the dashboard; status changes from `Not filed` to `Ready to file` and the button becomes `Proceed to File/Summary`.
9. Click `Proceed to File/Summary`, review the consolidated summary and (when there are up to 100 recipients) the recipient-wise summary for 4A, 4B, 6B, 6C and 9B. Download with `Download Summary (PDF)` / `DOWNLOAD(PDF)`. Click `File Statement`.
10. On `Returns Filing for Form GSTR1`, tick `Declaration`, select `Authorised Signatory`, then click `FILE WITH DSC` (`PROCEED`, select certificate, `SIGN`) or `FILE WITH EVC` (enter OTP, `VERIFY`). On success an ARN is shown and status becomes `Filed`; an SMS/email is sent to the authorised signatory(s).

### Nil GSTR-1

1. Follow steps 1–3 above to open the GSTR-1 page.
2. Tick `File Nil GSTR-1`. If saved or auto-populated records already exist, the portal shows an error that saved records are present in the form (**manual describes the message; exact popup text is screenshot-only**). Delete them first: either use `RESET` and confirm, or open the tile(s) with saved records, click the delete icon and `PROCEED`.
3. With the records cleared, tick `File Nil GSTR-1`; the `Nil File GSTR-1` page appears. Click `FILE STATEMENT`.
4. On `Returns Filing for GSTR1`, tick `Declaration`, select `Authorised Signatory`, and complete `FILE WITH DSC` or `FILE WITH EVC` as above. The success message includes the ARN; status becomes `Filed`. Use `DOWNLOAD FILED (PDF)` to download the filed nil return.
5. The nil manual says it is mandatory to have filed GSTR-3B and GSTR-1 for the immediate previous period before filing nil GSTR-1 (using the monthly or quarterly period applicable to the filer).

### Offline tool / JSON upload (GSTR-1 and periodic/quarterly GSTR-1)

1. Download the official Returns Offline Tool from the GST Portal's offline-tool/download section (see the Returns Offline Tool PDF below). It is desktop-only and supports up to 19,000 line items. For quarterly GSTR-1, select the quarter-ending month and include all three months' invoices in the tool before generating one JSON file.
2. Add data using one of the tool's options: manual entry, importing a full Excel workbook with multiple sheets, copy-paste from Excel, or CSV import. For CSV/Excel import, select the correct section first. Multi-rate rows in B2B, SEZ, Deemed Export, B2C Large, CDNR/CDNUR and Export sections must be entered in consecutive rows.
3. Use the tool summary to check totals, then click `GENERATE FILE` to create the JSON. The file must not exceed 5 MB. If it does, remove invoices, regenerate a JSON under 5 MB, and upload in multiple chunks. Give multiple files distinct names; the tool may reuse the same default filename pattern.
4. On the portal's `File Returns` page for the relevant period, click `PREPARE OFFLINE` in the GSTR-1/IFF tile. On the upload page click `Choose File`, browse to the `.json` file, and click `Open`. More than one JSON file or total data over 5 MB must be uploaded in multiple chunks.
5. A reference ID is generated. Status starts as `In-Progress` and later becomes `Processed` or `Processed with Error`. If errored, the Error Report column provides a link to generate the error file (the FAQ says this takes around 15 minutes and downloads as a `.zip` containing JSON). In the tool, open `Open Downloaded Error file from GST portal`, click `OPEN`, select the downloaded error file, correct the records, regenerate the JSON and upload again.
6. Before the return is filed, re-uploading a JSON overwrites the earlier uploaded records for that period on the portal. The tool cannot sign or file the return; after upload, return to the portal to generate the summary, review and file with DSC/EVC. A JSON whose supplier GSTIN is not the logged-in taxpayer's own is rejected; third-party JSON works only if it exactly matches the GST Portal format.

### Common mistakes and quoted errors (GSTR-1 / offline tool)

- **Nil filing with saved or auto-populated records:** the portal describes it as an error that saved records exist for the period; the exact popup is screenshot-only. Fix: clear those records with `RESET` or the tile delete icon, then tick `File Nil GSTR-1`.
- **Own GSTIN typed as the recipient in the offline tool:** error `"Receiver GSTIN needs to be different from Supplier GSTIN."` Fix: enter the recipient's GSTIN/UIN in `Receiver GSTIN/UIN`; the supplier GSTIN is the taxpayer's own.
- **Invalid recipient GSTIN format:** the portal error report shows `"Enter valid GSTIN/UIN"`. Fix: correct the GSTIN structure/entry, regenerate JSON and re-upload.
- **Summary will not generate / validation warning:** Table 12 B2B entries are mandatory when there is B2B data, and Table 13 is mandatory when any of Tables 4, 5, 6, 7, 8, 9, 10, 14 or 15 has data. Missing/mismatched Table 12 totals or missing Table 13 shows popup messages that are **screenshot-only in the manual; exact text not transcribed**. Fix: enter correct Table 12 HSN/rate totals and Table 13 document details, then click `Generate Summary` again. B2C Table 12 omissions or B2B/B2C mismatches outside the tolerated +/-10% show warnings; review them before proceeding.
- **HSN length error:** for aggregate turnover up to Rs. 5 crore, fewer than 4 HSN digits errors; above Rs. 5 crore, fewer than 6 digits errors; more than 8 digits errors. Non-numeric HSN input errors in the offline tool. Exact popup text is screenshot-only. Fix: enter an HSN/UQC/rate combination from the permitted drop-down/list.
- **Rule 14A/14B limit:** where registration under Rule 14A/14B applies, summary generation is blocked if taxes on registered supplies exceed Rs. 2.5 lakh per month (with the 14B exclusion for supplies to a person registered on the same PAN). The message is **screenshot-only; exact text not transcribed**. Fix: follow the manual's Rule 14A withdrawal/REG-32 process or correct the reported registered supplies.
- **B2CL invoice value threshold:** from August 2024, a B2CL (inter-State supply to an unregistered person) invoice must exceed Rs. 1,00,000; before August 2024 the threshold was Rs. 2,50,000. Below/equal to the threshold, report the supply in the applicable B2C Others table instead of B2CL. The tool's popup text is screenshot-only.
- **JSON upload fails size or supplier checks:** the portal rejects a JSON over 5 MB or one tied to another supplier's GSTIN. Fix: split into chunks under 5 MB, ensure the tool was prepared for the correct taxpayer GSTIN, and upload again before filing.
- **Duplicate invoices:** the offline tool may not detect a duplicate invoice from an earlier filed period; the portal rejects it only when JSON is uploaded. Fix: download the error JSON, open it in the tool, amend/delete the duplicate, regenerate and re-upload.
- **Other offline-tool checks:** date format should be `dd-mm-yyyy`; future invoice dates or a date after the tax period error; E-Commerce GSTIN is not allowed for SEZ/Deemed Export invoice types. Exact messages for some of these checks are in screenshots only.

## 2. Invoice Furnishing Facility (IFF) and QRMP

**Who / when.** Optional facility for quarterly filers under QRMP to pass credit for outward supplies in the first two months (M1 and M2) of a quarter. IFF has only these tables: `4A, 4B, 4C, 6B, 6C - B2B Invoices`, `9B - Credit / Debit Notes (Registered)`, `9A - Amended B2B Invoices`, and `9C - Amended Credit / Debit Notes (Registered)`. M3 must be reported in quarterly Form GSTR-1. Due date: 13th of the succeeding month for M1/M2. No late fee. If an IFF is submitted, it must be filed; an unfiled submitted IFF blocks filing of that quarter's GSTR-1. If IFF is not filed by the due date, the facility expires for passing that month's credit; the supply can be reported in the next IFF or in GSTR-1.

### Online walkthrough

1. Log in and open `Services > Returns > Returns Dashboard`; on `File Returns` select `Financial Year`, `Quarter` and `Period` (Month 1 or Month 2), then click `SEARCH`.
2. In the `Invoice Furnishing Facility` tile click `PREPARE ONLINE` (or `PREPARE OFFLINE` to upload JSON prepared with the Returns Offline Tool).
3. If saved (not submitted/filed) IFF records exist from M1/M2, clicking `PREPARE ONLINE` for the next month or M3 GSTR-1 shows a move/reset pop-up. Click `YES` to move saved records into the current month, or `NO` to delete them and start fresh. Only saved records can be moved, only within the same quarter; the pop-up is not shown if the prior IFF was already submitted/filed or has no records. To be able to file M2 IFF or M3 GSTR-1 you must either move or delete the expired saved records.
4. On `IFF – Invoice Details`, click the applicable tile (`4A, 4B, 4C, 6B, 6C - B2B Invoices`, `9B - Credit / Debit Notes (Registered)`, `9A - Amended B2B Invoice`, or `9C - Amended Credit / Debit Notes (Registered)`). Click `ADD DETAILS`, type receiver GSTIN/UIN, invoice/note details and line items, and click `SAVE`. Tax is auto-calculated from taxable value/rate and is editable; Cess is entered manually. The success message is `Request accepted successfully`; click `BACK`. Saved/submitted records can be edited/deleted under `Actions` until final filing.
5. Scroll to the bottom of the IFF page and click `GENERATE IFF SUMMARY`. The portal also generates it automatically every <30 minutes; a manual click is allowed only once every 10 minutes, and clicking sooner shows an error at the top of the page (**exact text is screenshot-only; not transcribed**).
6. Click `PREVIEW` to download the draft PDF (watermark `draft`) and review it. Tick the acknowledgement checkbox confirming that you reviewed the preview, that the information is correct and that no changes can be made after submitting; click `SUBMIT`, then `PROCEED`. Refresh the page; status becomes `Submitted`. Clicking `PREVIEW` again downloads the PDF with watermark `final`.
7. Click `FILE RETURN`. On `Returns Filing for GSTR1/ IFF`, tick `Declaration`, select `Authorised Signatory`, then click `FILE WITH DSC` (`PROCEED`, select certificate, `SIGN`) or `FILE WITH EVC` (enter OTP, `VERIFY`). Success shows an ARN; status becomes `Filed`; SMS/email is sent to the authorised signatory. A submitted IFF can be filed even after the due date according to FAQ Q11, but save/submit is not available after the IFF facility expires; if submitted, filing it is mandatory before the quarterly GSTR-1. See the official-wording conflict on late IFF below.

> **Official-wording conflict on late IFF:** IFF FAQ Q3 says "The facility to Save/Submit details in IFF remains open till 13th of the succeeding month and such details can be filed even after 13th", then says an IFF not Submitted/Filed by the due date expires and the taxpayer cannot pass on credit for that month. Q5 says IFF is "not allowed to be filed after the due date". Q11 says "Post IFF due date, you will be able to only view or download the IFF form and not Save or Submit the form. However, submitted IFF can be filed even after the due date." Because these official answers differ, treat the exact late-window behaviour as needing live verification; do not rely on saving or submitting an unsubmitted IFF after expiry.

### Offline tool / JSON upload

IFF supports `PREPARE OFFLINE` using the same Returns Offline Tool as GSTR-1. For IFF, only the four applicable tables listed above are available in the tool. The tool allows up to 19,000 line items; generate the JSON with `GENERATE FILE` (maximum 5 MB), upload it through `PREPARE OFFLINE` > `Choose File` > `Open`, and handle errors by downloading the error report and opening it in the tool's `Open Downloaded Error file from GST portal` tab. As with GSTR-1, re-uploading before filing overwrites the earlier JSON data, and the tool cannot sign or file the IFF.

### Common mistakes and errors (IFF)

- **Trying to save/submit after the IFF due date:** FAQ Q11 says that post due date only view/download is available and an unsubmitted IFF cannot be saved/submitted, but a submitted IFF can still be filed; FAQ Q3/Q5 wording conflicts (see the conflict note above). Fix: file the submitted IFF in time (or as permitted for already-submitted IFFs), or report the missed supplies in a later IFF/quarterly GSTR-1. (No late fee applies.)
- **Ignoring the M1/M2 move/reset prompt:** the prompt is required when saved records exist. Choose `YES` to move or `NO` to delete them before filing M2 IFF or M3 GSTR-1. The pop-up wording is **screenshot-only; exact text not transcribed**.
- **IFF value exceeds the prescribed limit:** cumulative taxable value of normal B2B plus CDNR records in IFF must stay within the prescribed rules limit. On submission the status changes to `Error in Submission`; the manual explains that the cumulative value of all records reported in that month's IFF must be within the limit. Fix: click `BACK`, remove some records and report them in the next IFF or quarterly GSTR-1, then submit again. Exact pop-up wording is screenshot-only.
- **Clicking `GENERATE IFF SUMMARY` repeatedly:** the manual limit is one manual generation every 10 minutes (automatic generation every <30 minutes); attempts sooner show a top-of-page error (**screenshot-only**). Fix: wait for the interval to pass.
- **Submitted IFF left unfiled:** this blocks the quarterly GSTR-1. Fix: complete `FILE RETURN` with DSC/EVC (FAQ Q11 says a submitted IFF can be filed after the due date; see the conflict note above).

## 3. Form GSTR-3B: monthly and quarterly

**Who / when.** Normal and casual taxpayers must file GSTR-3B even for a nil period. Monthly due date: 20th of the following month. Quarterly (QRMP) due date: 22nd or 24th of the month following the quarter, as notified for the State/UT. For quarterly filers the GSTR-3B tile is available only for the last month (M3) of the quarter. Form GSTR-3B cannot be amended or reset once filed.

### Online non-nil walkthrough

1. Log in and open `Services > Returns > Returns Dashboard`; on `File Returns` select `Financial Year`, `Quarter` and `Period` (Month), then click `SEARCH`.
2. In the `Form GSTR-3B` tile click `PREPARE ONLINE` (or `PREPARE OFFLINE` for JSON upload). A quarterly filer selects the last month of the quarter, for example June or September; the tile is not available for M1/M2.
3. Answer the questionnaire and click `NEXT`. For a normal (non-nil) return, use the normal options as applicable. If auto-population exists from GSTR-1/1A or GSTR-2B, the manual notes that only the first question may be displayed.
4. The `System Generated Summary` / system generated GSTR-3B summary is displayed. Click `CLOSE` to go to the form. `SYSTEM GENERATED GSTR-3B` downloads the system-computed summary from GSTR-1/1A and GSTR-2B (and auto-populated interest where available). Auto-populated values are editable, but the taxpayer must verify them.
5. On the GSTR-3B page click each applicable tile: `3.1 Tax on outward and reverse charge inward supplies`, `3.1.1 Supplies notified under section 9(5) of the CGST Act, 2017`, `3.2 Inter-state supplies`, `4. Eligible ITC`, `5. Exempt, nil and Non-GST inward supplies`, `5.1 Interest and Late Fee for previous Tax Period`, and `6. Payment of Tax`.
   - **Auto-populated from GSTR-1/1A:** 3.1(a, b, c, e), 3.1.1 and 3.2 (subject to applicable rule changes). **Auto-populated from GSTR-2B:** 3.1(d), 4A(1), 4A(3), 4A(4), 4A(5) and 4D(2). Check the form's own table labels.
   - Enter or verify amounts (`Total Taxable Value`, Integrated Tax, Central Tax, State/UT Tax, Cess) and click `CONFIRM` for each tile. For 3.1.1, liabilities shown in row (i) are payable in cash only. Edited cells that vary from the auto-populated figures are highlighted red with a warning; hovering shows both system-computed and entered values. The red/warning is not a block: the taxpayer can still save and file, but should reconcile against `SYSTEM GENERATED GSTR-3B`.
   - In 5.1, select the declaration checkbox if declaring interest liability and review the system-computed interest/late fee. Reducing the system-computed interest within the allowed limit shows warning message(s); reducing it beyond the allowed percentage disables `CONFIRM` until the entered value falls within the permissible limit and shows an error message (exact warning/error text is **screenshot-only; not transcribed**). Downward edits are highlighted red with a warning; hover to see the system-computed and entered amounts. Use `RE-COMPUTE INTEREST` to have the system recompute interest from the latest parameters and update the system-generated GSTR-3B PDF (`SAVE GSTR3B` is disabled while recomputation is in progress); then enter the updated interest values from the PDF and save. Click `CONFIRM`.
6. **Click `SAVE GSTR3B` after confirming the tables.** The manual advises saving if exiting to complete later; this is also essential before payment (see common mistakes).
7. Review the return with `PREVIEW DRAFT GSTR-3B` (downloads a draft PDF, watermark `draft`). Confirm liabilities and ITC before paying; after payment is made you cannot go back and change the form.
8. Click `PROCEED TO PAYMENT`. On the payment page use `MAKE PAYMENT/POST CREDIT TO LEDGER` when available cash/credit is sufficient (or no payment is due). ITC utilisation is auto-populated on the optimum basis but can be edited; the `Additional Cash Required` column shows any cash shortfall. If cash is short, click `CREATE CHALLAN` (or accept the insufficient-balance prompt by clicking `YES`), select `Payment Modes` as `E-Payment/ Over the Counter/ NEFT/RTGS` and click `GENERATE CHALLAN`. Complete bank payment and return to the portal.
9. After payment confirmation click `YES` to proceed. If `TAX LIABILITY BREAKUP, AS APPLICABLE` is shown for auto-populated values, click it, save the tax-period-wise breakup values and return to the filing page; the declaration checkbox and `Proceed to File` remain disabled until the breakup is saved. (From September 2024, negative liabilities reported in 3.1 or 3.1.1(i) display as negative values on this page; only positive values can be entered as breakup for earlier periods.) Then tick the declaration, select `Authorised Signatory`, and click `FILE GSTR-3B WITH DSC` (`PROCEED`, select certificate, `SIGN`) or `FILE GSTR-3B WITH EVC` (enter OTP, `VERIFY`).
10. On success, an ARN is generated and status becomes `Filed`. Download the filed return with `DOWNLOAD FILED GSTR-3B`; the filed PDF bears watermark `final`.

### Nil GSTR-3B

A nil GSTR-3B is available only when all four conditions are met: no auto-populated data from GSTR-1/1A or IFF (applicable only if GSTR-1 was filed as a nil return), no auto-populated data from GSTR-2B (no GSTR-2B generated for the period), no manual entries by the taxpayer, and no outstanding interest or late-fee liability. The FAQ adds that if the system has calculated interest for the current return period, a nil return cannot be filed and the nil-filing option is disabled. Official wording about the screen differs: the main manual says if any condition is not met the `Yes` radio button is disabled and `No` is selected by default, while the dedicated nil-return manual says the questionnaire page is hidden by default if any condition is not satisfied and `Is nil return` is marked `No`. Treat the exact live rendering as needing verification.

1. Follow steps 1–2 above, then on the questionnaire select `Yes` for the nil-return option and click `NEXT`.
2. Click `PREVIEW DRAFT GSTR-3B` to review the all-zero draft (Table 6.1 is absent for a nil return; PDF watermark `draft`).
3. Tick the declaration, select `Authorised Signatory`, and click `FILE GSTR-3B WITH DSC` (`PROCEED`, certificate, `SIGN`) or `FILE GSTR-3B WITH EVC` (OTP, `VERIFY`).
4. Success shows ARN and status `Filed`. Download with `DOWNLOAD FILED GSTR-3B`; the PDF bears watermark `final`.

### Offline tool / JSON upload (GSTR-3B)

1. Log in to the GST Portal at `www.gst.gov.in` and go to `Downloads > Offline tools > GSTR3B Offline Utility > Download`. Unzip `GSTR3_Excel_Utility.zip` and double-click `GSTR3B_Excel_Utility`; click `Enable Editing` and then `Enable Content` in the Excel sheet if prompted.
2. Enter the GSTIN, select mandatory `Year` and `Month` (`Legal name of registered person` is optional). Fill the applicable GSTR-3B worksheet tables (3.1, 3.1.1, 3.2, 4, 5 and 5.1). For applicable sections of Table 3.1, enter only the CGST amount; an equal SGST amount is populated from the CGST amount (if the SGST amount is not equal, change it on the portal). Table 3.1.1 is auto-populated from GSTR-1 and is shown from the July 2022 return period. From September 2024 onwards, negative values can be entered and saved in Tables 3.1, 3.1.1 and 3.2. In 5.1 enter only the interest amount.
3. Click `Validate`; fix any comments shown under `Review > Show All Comments` and validate again. JSON generation is allowed only after validation succeeds. Click `Generate File`; a confirmation says the JSON has been generated and a `GSTR` folder is created on the desktop containing it.
4. On the portal select `Services > Returns > Returns Dashboard`, choose the period and `SEARCH`, then in the `GSTR-3B` tile click `PREPARE OFFLINE`. Click `Choose File`, select the JSON and click `Open`. On successful validation and processing the details populate the corresponding tables; validation errors are shown on the portal. If Table 4A(2)/4A(3) exceeds Table 3.1(d) plus the statement closing balance (or vice versa), the JSON is processed with warnings in the relevant table and dashboard.
5. Before submission, the JSON can be uploaded multiple times; each upload overwrites the earlier data and tables/preview reflect only the last JSON. The offline tool cannot sign or submit the return; after upload use the portal to preview, save, offset liability and file with DSC/EVC.

### Common mistakes and quoted errors (GSTR-3B)

- **Paying before saving the form:** the FAQ describes the result as all values automatically reflecting as `"Zero"` and the form status showing submitted when payment was attempted without saving the entered details. Fix: click `CONFIRM` in each tile and then `SAVE GSTR3B` before `PROCEED TO PAYMENT` / `MAKE PAYMENT/POST CREDIT TO LEDGER`.
- **Insufficient Electronic Cash Ledger balance:** the manual's prompt is `"You do not have sufficient balance in Electronic Cash Ledger. Do you want to Create challan?"` Fix: click `YES`, enter/choose `Payment Modes` (`E-Payment/ Over the Counter/ NEFT/RTGS`) and `GENERATE CHALLAN`, or add cash to the Electronic Cash Ledger first.
- **Nil return option not selectable:** check the four nil conditions and interest/late-fee liability. Auto-populated GSTR-1/1A/IFF or GSTR-2B data, manual entries, or outstanding interest/late fee prevent the nil option; clear/correct the data or use the normal/zero-liability filing route as applicable, and verify the condition status on the live screen.
- **Red highlighted auto-populated cells:** downward edits to 3.1/3.2/4B or upward edits to 4A, or mismatch with GSTR-1/1A/2B, trigger a warning but do not block filing; hover to compare system and entered values and reconcile before paying. Respect the manual's 5.1 limits if reducing computed interest.
- **Offline Table 3.2 too high:** integrated tax in Table 3.2 cannot exceed the sum of 3.1(a) plus 3.1.1(i); `Validate` shows an error with the correct amount (exact popup text is **screenshot-only; not transcribed**). Fix: reduce Table 3.2 or correct 3.1(a)/3.1.1(i), then validate and regenerate the JSON.
- **Post-upload ITC or 4A/4D warnings:** after upload, the portal may show warnings where specified ITC/4A(2)/4A(3) figures exceed 3.1(d) plus the statement closing balance (or vice versa), or where 4D(1) exceeds available ITC; the manual says processing still completes with warnings in some cases. Review the warnings and correct the figures before filing.
- **No revision:** GSTR-3B cannot be revised or reset once filed; plan amendments through later returns as permitted. Payment made via `MAKE PAYMENT/POST CREDIT TO LEDGER` locks the form for that period.

## 4. Form GST CMP-08 (composition quarterly statement)

**Who / when.** Taxpayers registered as composition taxpayers or who opted into composition through Form GST CMP-02. Due date: 18th of the month succeeding the quarter (or as extended by notification). Mandatory for every applicable quarter even if liability is nil. No late fee. Liabilities are payable only in cash, not by ITC. Once filed, CMP-08 cannot be revised. Negative liability in a quarter is carried forward and shown in the next quarter's Table 4 under `Adjustment of negative liability of previous tax period`.

### Online non-nil walkthrough

1. Log in at `www.gst.gov.in` and open `Services > Returns > Returns Dashboard` (or the dashboard `Returns Dashboard` link).
2. On `File Returns`, select `Financial Year` and `Return Filing Period` (Quarter) and click `SEARCH`.
3. In the `GST CMP-08` tile click `PREPARE ONLINE`. The page shows the `Summary of self-assessed liability` and Table 3.
4. Enter the applicable details in Table 3 (taxpayer-typed; these are not pre-filled from GSTR-1) and click `SAVE`. A success message appears; click `OK`.
   - If Central Tax or State/UT Tax exceeds the reported Taxable Value, the error is `"Taxable value should be greater than tax amounts"`. Fix the taxable value or tax figures.
   - If all fields are blank/all zero, a pop-up blocks saving; **exact popup text is screenshot-only; not transcribed**. Enter the liability or use the nil route below.
5. After saving, `PREVIEW DRAFT GST CMP-08` is enabled. Click it to download the draft PDF and review.
6. Click `PROCEED TO FILE`. For a composition taxpayer dealing only in goods under Section 10(1), service supplies above 10% of preceding financial year turnover or Rs. 5 lakh (whichever is higher) trigger the warning `"As you are dealing in goods under Section 10(1), service supply should be within 10% of preceding FY turnover or Rs. 5 lakhs whichever is higher"`. Check/correct the reported service supplies.
7. If the last applicable GSTR-3B due as a normal taxpayer has not been filed, the portal blocks with `"You have not filed last tax period's return as a normal taxpayer. Please file the same before attempting to file statement in Form GST CMP-08."` Fix: file that outstanding GSTR-3B first, then return to CMP-08.
8. After clicking through any information message (`OK`), the payment page shows the Electronic Cash Ledger balance and `Additional Cash Required`.
   - If cash balance is sufficient, no additional cash is needed; proceed to preview and filing.
   - If cash is short, click `CREATE CHALLAN`. On `Create Challan`, `Total Challan Amount` and `Total Challan Amount (In Words)` are auto-populated and not editable. Select `Payment Modes` as `E-Payment/ Over the Counter/ NEFT/RTGS`, click `GENERATE CHALLAN`, then `DOWNLOAD` and `MAKE PAYMENT`; complete the bank payment (Net Banking redirect, or pay via bank for Over the Counter/NEFT/RTGS). Return to `Returns Dashboard`; additional cash required should now be Nil.
9. Click `PREVIEW DRAFT GST CMP-08 (PDF)` to review. Tick the `Declaration` checkbox, select the `Authorised Signatory` from the drop-down, and click `FILE GST CMP-08`. On the warning pop-up click `YES`.
10. On the `Submit Application` page click `FILE WITH DSC` (select certificate, `SIGN`), `FILE WITH EVC` (enter OTP, `VALIDATE OTP`), or `FILE WITH STAK` (single-time authentication key from the `GST Secure OTP` app; the button is enabled only after activating STAK under `My Profile > Activate/Deactivate STAK`).
11. Success shows an ARN and status `Filed`; go `BACK` and click `DOWNLOAD FILED GST CMP-08`. On the `Download Filed Form CMP-08` page, status shows `FILED`; click `DOWNLOAD` then `GENERATE SIGNED PDF OF FILED CMP 08` to prepare the signed PDF (allow up to about 5 minutes before clicking again; early click warning is screenshot-only).

### Nil CMP-08

On the `Summary of self-assessed liability` page tick `File Nil GST CMP-08`. The page displays text and a `here` link to continue; click the link, then proceed through the preview/file steps and sign with DSC/EVC/STAK as above. Even a nil CMP-08 is mandatory for the quarter; there is no late fee and no offline tool.

### Offline tool

None. Official FAQ 8 says there is no offline tool for preparing Form GST CMP-08. Do not look for a JSON upload path for this statement. (The official troubleshooting page separately documents nil filing through SMS, which is not covered by this online walkthrough.)

### Common mistakes and quoted errors (CMP-08)

- **Tax exceeds taxable value:** `"Taxable value should be greater than tax amounts"`. Fix: correct Table 3 taxable value or Central/State tax before `SAVE`.
- **All-zero or blank Table 3:** saving is blocked by a pop-up (**exact text screenshot-only**). Fix: enter the liability details, or tick `File Nil GST CMP-08` for a genuine nil quarter.
- **Unfiled prior normal GSTR-3B:** `"You have not filed last tax period's return as a normal taxpayer. Please file the same before attempting to file statement in Form GST CMP-08."` Fix: file the outstanding GSTR-3B (for the period before composition took effect) first.
- **Section 10(1) service-supply limit:** `"As you are dealing in goods under Section 10(1), service supply should be within 10% of preceding FY turnover or Rs. 5 lakhs whichever is higher"`. Fix: check the preceding FY State/UT-specific turnover and correct the service-supply values.
- **Trying to use ITC or a late-fee route:** CMP-08 liabilities are payable only through the Electronic Cash Ledger, not ITC; there is no late fee and no revision after filing. If cash is short, create a challan rather than reducing the liability.
- **No offline JSON:** any JSON/offline workflow is inapplicable to CMP-08.

## 5. Form GSTR-4 (Annual Return, FY 2019-20 onwards)

**Who / when.** Composition taxpayers for any part of the financial year, including those who opted out or had registration cancelled during the year. Due date: 30th of the month succeeding the financial year, or as extended. Mandatory; cannot be revised after filing. All applicable CMP-08 statements for the year must be filed first. Late fee applies if filed late, including a nil GSTR-4; tax, interest and late fee are discharged through the Electronic Cash Ledger only, and late fee must be paid even for a late nil return.

**Current annual offline support:** the current annual manual and FAQ describe online preparation/filing only. The PDF `gstr4offlineutility.pdf` on the tutorial site is dated 10/01/2018 and belongs to the old quarterly GSTR-4 utility; do not present or use it as an offline tool for the current annual return.

### Online non-nil walkthrough

1. Log in and open `Services > Returns > Annual Return` (or the dashboard `Annual Return` link). The `File Annual Returns` page appears.
2. Select the `Financial Year` and click `SEARCH`. The `File Returns` page appears. In the `Annual Return GSTR-4` tile click `PREPARE ONLINE`. This button is enabled only after all applicable CMP-08 statements for the year are filed.
3. On the `GSTR-4 Annual Return` page, type the aggregate turnover of the previous financial year and click `SAVE`. Enter `0` if registered during the current FY or if turnover was nil. You cannot proceed without this; other buttons enable after saving. The confirmation says the save request has been acknowledged.
4. Add or view tables using the `"Select tables to add/view details"` drop-down:
   - `4A. Inward supplies from registered supplier (other than reverse charge)`: click the table, enter `Supplier/ECO GSTIN`, click `Add (+)`, enter item details (tax rate, taxable value and other required fields), and `SAVE`. Details are net of credit/debit notes and advances. Tax is auto-calculated from taxable value/rate and is editable; Cess is entered manually. From FY 2024-25 onwards the manual notes GSTR-1A values also flow into 4A/4B.
   - `4B. Inward supplies from registered supplier (reverse charge)`: same table/add-item/save pattern for reverse-charge inward supplies (inward supplies not attracting reverse charge belong in 4A, not 4B). Negative values are allowed here for net advances, credit/debit notes and amendments; tax is auto-calculated from taxable value/rate and is editable, and Cess is entered manually.
   - `4C. Inward supplies from unregistered supplier`: tick `Reverse Charge` if applicable, enter `Supplier PAN` (optional), `Trade/Legal Name`, `Supply Type`, and item details, then `SAVE`. Negative values are allowed for net advances, credit/debit notes and amendments. Tax is auto-calculated from taxable value/rate and is editable; Cess is entered manually.
   - `4D. Import of Service`: click `Add (+)`, enter item details (Integrated Tax auto-calculated/editable, Cess entered manually), then `SAVE`. Negative values are allowed for net advances, credit/debit notes and amendments.
   - `5. Summary of CMP-08`: auto-populated from filed CMP-08 data for the year; non-editable.
   - `6. Tax rate wise inward and outward supplies`: has separate `Outward Supplies` and `Inward Supplies` tabs. Type the outward supplies details manually in rows 12–16; negative values are allowed for net advances/credit/debit notes/amendments. Reverse-charge inward details from 4B, 4C and 4D auto-populate into rows 1–11 only after clicking `Proceed to File`/`PROCEED TO FILE`; before that the balance shows zero. Click `SAVE`.
   - `7. TDS/TCS credit received`: auto-drafted from TDS/TCS returns/statements accepted and credited to the Electronic Cash Ledger during the year; non-editable.
   - After saving records, click `Edit`/`Delete` under the `Action` column to correct them. Refresh after saving; records first appear under pending records with status `Processed with error` if validation fails, and an `Edit` action lets you see the error and correct it. `Download CSV` exports added records; `Search`, `Records Per Page` and action icons are available.
5. Go back to the GSTR-4 page, click `Compute Liabilities`, wait, then click `Refresh`. `Compute Liabilities` is replaced by `Proceed to File` and a Ready to file message appears. Review the draft with `DOWNLOAD GSTR-4 SUMMARY (PDF)` / `DOWNLOAD GSTR-4 (EXCEL)`.
6. Click `PROCEED TO FILE`. If outward-supply liability in Table 6 is not declared or is less than 10%/Rs. 1,000 compared with liabilities declared in CMP-08 statements, a warning is displayed; click `OK`. Its exact wording is **screenshot-only; not transcribed**. Review the Form GSTR-4 preview and click `CONTINUE`.
7. On the payment page `8. Tax, Interest, late fee payable and paid`, tax and late fee are auto-drafted; any `Interest payable` is typed by the taxpayer. Liabilities are paid through the Electronic Cash Ledger only. If the available balance is short, click `CREATE CHALLAN`, choose `E-Payment/ Over the Counter/ NEFT/RTGS` and `GENERATE CHALLAN` to pay the balance. `FILE GSTR-4` is enabled only when no additional cash is required to be paid and the declaration and signatory have been selected.
8. Tick `Declaration`, select `Authorized Signatory` (the GSTR-4 manual uses this spelling; copy the on-screen spelling), and click `FILE GSTR-4`, then `YES`.
9. On the `File return/statement` page click `FILE WITH DSC` or `FILE WITH EVC`. The success message shows the ARN; status becomes `Filed`; SMS/email confirmation is sent. Download the filed summary with `DOWNLOAD GSTR-4 SUMMARY (PDF)` / `DOWNLOAD GSTR-4 (EXCEL)`. Later view/download is under `Services > Returns > View/Download Filed Returns`.

### Nil GSTR-4

A nil GSTR-4 is available only if, for all applicable quarters of the year, you made no outward supply, received no goods/services, have no other tax liability to report, and filed every applicable CMP-08 as Nil.

1. Complete the annual-return entry steps above (including the previous-year aggregate turnover field; enter `0` if registered during the current FY or turnover was nil).
2. Tick `File Nil GSTR4`, click `PROCEED TO FILE`, then again `PROCEED TO FILE`, and `CONTINUE`.
3. Preview, then handle payment: interest can be entered in the `Interest payable` column; late fee is auto-calculated if filed after the due date and must be paid (also for a late nil return) from the Electronic Cash Ledger or through `CREATE CHALLAN` if cash is short.
4. Complete the declaration and signature steps (`Declaration`, `Authorized Signatory`, `FILE GSTR-4`, `YES`, then `FILE WITH DSC` or `FILE WITH EVC`). ARN is generated and status changes to `Filed`.

### Common mistakes and errors (GSTR-4)

- **`PREPARE ONLINE` disabled:** all applicable CMP-08 statements for the relevant FY must be filed first. Fix: file the outstanding CMP-08 quarter(s), then return to `Services > Returns > Annual Return`.
- **Not entering previous-year aggregate turnover:** the page does not let you proceed without it; enter `0` when registered during the current FY or turnover was nil.
- **Table 6 outward liability missing/too low vs CMP-08:** `PROCEED TO FILE` shows a warning; exact wording is **screenshot-only; not transcribed**. Fix: reconcile internal supplies and outward supplies reported in CMP-08, declare the correct Table 6 outward liability and save.
- **Records pending or errored:** refresh the page; if status is `Processed with error`, use `Edit` under `Action` to view and correct the error. If records are still processing, wait and refresh. The warning message in the FAQ is screenshot-only.
- **Late fee not paid:** `FILE GSTR-4` stays disabled while additional cash is required (declaration and signatory must also be selected). Pay late fee/interest through the cash ledger or a challan. A late nil return also attracts late fee.
- **Trying to revise after filing:** GSTR-4 cannot be revised after it is filed.
- **Using the old 2018 offline utility:** the `gstr4offlineutility.pdf` utility is for the discontinued old quarterly GSTR-4; use the current online annual-return flow unless a new official annual offline utility is expressly published.

## Official sources checked

- **GSTR-1**
  - Manual: https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm
  - FAQs: https://tutorial.gst.gov.in/userguide/returns/GSTR_1.htm
  - Nil GSTR-1 manual: https://tutorial.gst.gov.in/userguide/returns/Manual__Filing_Nil_Form_GSTR-1_Online_by_Normal_Taxpayer.htm
  - Returns Offline Tool manual/FAQs: https://tutorial.gst.gov.in/downloads/invoiceuploadofflineutility.pdf
- **IFF / QRMP**
  - Manual: https://tutorial.gst.gov.in/userguide/returns/Manual_IFF.htm
  - FAQs: https://tutorial.gst.gov.in/userguide/returns/FAQs_IFF.htm
  - Returns Offline Tool manual/FAQs: https://tutorial.gst.gov.in/downloads/invoiceuploadofflineutility.pdf
- **GSTR-3B**
  - Manual: https://tutorial.gst.gov.in/userguide/returns/Create_and_Submit_GSTR3B.htm
  - FAQs: https://tutorial.gst.gov.in/userguide/returns/GSTR3B.htm
  - Nil return manual: https://tutorial.gst.gov.in/userguide/returns/GSTR3B_-_File_Nil_Return.htm
  - Offline utility manual/FAQs: https://tutorial.gst.gov.in/downloads/gstr3bofflineutility.pdf
  - SMS troubleshooting (not walked through here): https://tutorial.gst.gov.in/userguide/returns/Troubleshooting_Errors_3b.htm
- **GST CMP-08**
  - Manual: https://tutorial.gst.gov.in/userguide/returns/Manual_CMP02.htm
  - FAQs: https://tutorial.gst.gov.in/userguide/returns/FAQs_CMP02.htm
  - SMS troubleshooting (not walked through here): https://tutorial.gst.gov.in/userguide/returns/errors_cmp08.htm
- **GSTR-4 (Annual Return)**
  - Manual: https://tutorial.gst.gov.in/userguide/returns/manual_GSTR4annual.htm
  - FAQs: https://tutorial.gst.gov.in/userguide/returns/faq_GSTR4annual.htm
  - Old quarterly GSTR-4 utility (dated 10/01/2018; **not current annual workflow**): https://tutorial.gst.gov.in/downloads/gstr4offlineutility.pdf

Still to verify live when a dummy/test GST login is available: exact menu wording, popup/warning text shown only in manual screenshots, and label capitalization. The guides in `lib/filing/guides.ts` should remain `verified: false` until then.
