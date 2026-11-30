# GST notice assistant

Open **GST notice assistant** at `/compliance/notices`. Paste up to 20,000 characters and select **Analyse notice**. The browser parses the text and shows the evidence for its classification. Compare the extracted details with the original and edit any missing or incorrect fields. The deadline recalculates immediately. Set **As of date** to the date you want to assess. It starts at 18 November 2026 for the demo.

The tracker saves the form, reference, due date and its source in this tab's session. Use **Update tracker** after editing a tracked analysis. Entries without a due date appear after dated entries. Checklist progress is keyed by a hash of the pasted text. The full notice stays in browser memory. If you ask a question in Ask Kosh, the question includes summary facts such as the first listed amount and the deadline source. Listed amounts can represent different things, such as tax and interest, so they are displayed separately.

Kosh AI never files or sends a reply. A person or CA reviews the outline and submits the response on the GST portal. The assistant does not provide legal advice.

## Forms and reply routes

| Form | Purpose | Reply route | Typical fallback |
| --- | --- | --- | --- |
| ASMT-10 | Scrutiny of returns | ASMT-11 | 30 calendar days |
| DRC-01 | Summary of a demand show-cause notice | DRC-06 | 30 calendar days |
| DRC-01A | Pre-show-cause intimation | DRC-01A Part B on the portal | |
| DRC-01B | GSTR-1/IFF vs GSTR-3B tax liability difference | DRC-01B Part B on the portal | |
| DRC-01C | GSTR-3B vs GSTR-2B input tax credit difference | DRC-01C Part B on the portal | 7 calendar days |
| REG-03 | Registration clarification | REG-04 | 7 working days |
| GSTR-3A | Return filing default | File the pending returns | 15 calendar days |
| ADT-01 | GST audit notice | Follow the notice instructions for records and attendance | 15 calendar days |
| RFD-08 | Proposed refund rejection | RFD-09 | |
| CMP-05 | Composition eligibility show cause | CMP-06 | |

Unrecognised forms get general guidance. For demand notices, section 74A applies from FY 2024–25 onward and sections 73 and 74 apply through FY 2023–24. The extractor reports the section it finds in the notice and leaves it blank when absent.

## Deadline order

1. Use the printed reply date when the text gives a clear date. A date explicitly corrected by the user also takes priority.
2. Otherwise add the stated calendar or working days to the notice date. Counting begins after that date. For a window tied to receipt, service or communication, the page labels the notice-date calculation as an estimate and asks for the confirmed deadline.
3. If no reply date or window is stated, use the typical period in the table when the form and notice date are known. The page labels it **Typical, verify on your notice**. When the text contains a deadline the parser recognises as unclear or conflicting, it asks for clarification.

Working days skip Saturdays and Sundays. The calculator does not account for public holidays or move dates to the next business day. Status uses calendar days from the selected as-of date. Negative is overdue, 0–3 is due within three days, and more than 3 is upcoming.

## Uncertainty to check against the original

- ASMT-10 descriptions differ between 15 and 30 days. Use the printed reply date or period.
- DRC-01 uses the date or time allowed in the notice. The 30-day fallback is indicative.
- REG-03 descriptions differ between seven working days and 60 days. Verify the actual notice and portal.
- GSTR-3A commonly uses 15 days. Check the trigger date and listed return periods.
- ADT-01's 15-day fallback is indicative. Check the scheduled audit and document instructions.
- Extensions, differences between issue and service dates, portal instructions and case-specific directions can affect the real due date. The parser handles primarily English form names and labels and recognises Devanagari and Kannada digits. It does not read annexures or verify a GSTIN against a registry.

## Extending support

1. Add the form and keyword evidence in `lib/notices/classify.ts`, then add EN, HI and KN guidance and the checklist in `lib/notices/guidance.ts`.
2. Add a typical period to `lib/notices/deadline.ts` only when appropriate. Add extraction patterns in `lib/notices/extract.ts` and update the table above.
3. Add a realistic synthetic fixture and deadline assertions in the notice tests. Keep copy and placeholder keys in sync across languages in `lib/noticeText.ts`. Run `npm run typecheck` and `npm test` from `apps/ca-workbench-web`.
