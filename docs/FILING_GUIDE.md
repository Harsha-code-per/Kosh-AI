# Filing Guide

Open `/filing` beside the official portal. Kosh AI shows instructions and calculates comparison figures locally. Only the taxpayer or authorised signatory operates the government site. Switching returns clears the current figures.

## Cholan’s verification checklist

Repeat for each return and period. Keep the guide marked **Being verified** until all checks are complete.

- [ ] Record the guide name, assessment year or GST period, filing frequency, date and reviewer. Use an authorised account on [Income Tax](https://www.incometax.gov.in/) or [GST](https://www.gst.gov.in/). Keep passwords and OTPs out of Kosh AI and review notes.
- [ ] Check the current official form instructions for eligibility and exclusions. Read the guide’s review questions below.
- [ ] Follow each numbered step in order. Write down the step number, actual English menu path and exact field or button text. Mark each field editable, pre-filled or calculated. Record any missing screen and the choice that opens it.
- [ ] Compare sample arithmetic in Kosh AI against a separate calculation. Use only real authorised figures on the portal. Check rupees versus paise, rounding, tax columns and which totals are for comparison only.
- [ ] Check preview, payment and signing screens against official help or an authorised real filing. Stop before payment, submission or signing during a walkthrough. Never submit a test return.
- [ ] Read Hindi and Kannada alongside English. Ask a speaker to follow each version. Check the English field names remain visible.
- [ ] Try Tab, phone width, copying into a blank local note and copying with clipboard permissions denied. Check the selected number contains no currency symbol or commas.
- [ ] Give the maintainer corrections, official references, date and any unresolved issues. Remove names, PAN, GSTIN, contact details and account data from evidence. Keep unresolved guides unverified.

## What needs checking

| Guide | Review questions |
| --- | --- |
| ITR-1 | Does AY 2026-27 allow two properties for this filer? How are occupancy, interest, salary and bank interest split? |
| ITR-4 | Confirm business and profession limits, cash share, permitted receipt modes and timing. Check 44AD and 44ADA screens, higher profit declarations, rounding and closing balances. |
| Both ITRs | Confirm regime and filing section prompts, AIS and 26AS reconciliation, tax paid, preview, validation and e-verification order. |
| GSTR-3B | Confirm table 3.1(a) and table 4 auto-fill, corrections, reversals and table 6.1 offsets. The same-head estimate omits cross-use, opening balances, other liabilities and fees. |
| GSTR-1 | Check QRMP and IFF treatment, B2C Large limits, notes, HSN, documents and summary controls. |
| CMP-08 | Check table 3 turnover base, exempt supplies, reverse charge, interest and payment sequence. |
| GSTR-4 | Check annual access, purchase rows, quarterly totals, annual rate rows and balance payment in tables 4 to 6 and 8. |
| All GST | Confirm filing periods, exact tile labels, preview, declaration, signing methods and ARN. |

## Sample checks in Kosh AI only

- 44AD digital ₹1,000 plus cash ₹500 gives ₹100. Digital ₹5 plus cash ₹2.50 rounds to ₹1. A blank cash box should hide the result.
- 44ADA fees ₹2,46,800 gives copy text `123400`. With ₹12 interest and ₹3 other income the total is ₹1,23,415. This assumes the calculated profit is the declared profit.
- GSTR-3B output ₹1, ₹3, ₹0.50 and eligible credit ₹2, ₹1, ₹0.60 in IGST, CGST, SGST order give estimates ₹0, ₹2, ₹0. Check actual offsets on the portal.
- For arithmetic only, ₹123.45 at a sample 1.5% gives ₹1.85. Use a confirmed combined rate and applicable turnover for the quarter or year. Never put the combined figure into a single tax column.

## Adding or updating a guide

1. In `apps/ca-workbench-web/lib/filing/types.ts`, extend the guide ID union if needed. Add optional money inputs in bigint paise. Keep missing values distinct from zero.
2. In `values.ts`, export a pure calculator returning a translated label and basis, paise and plain copy text, or null for missing inputs. Add tests for boundaries, rounding and missing values.
3. In `guides.ts`, add the guide to `guides`. Set the official root, period, eligibility, prerequisites, 6–12 steps and open questions in `sourceNote`. Use English, Hindi, Kannada in that order. Keep the exact English portal label in `fieldLabel`. Start with `verified: false`, `lastVerified: null` and empty videos. Add only reviewed HTTPS videos with a language and title.
4. Wire required fields and any multi-column display in `app/filing/FilingGuide.tsx`. Add translated interface text in `lib/filingText.ts`. Update the guide inventory test.
5. From `apps/ca-workbench-web` run `node --experimental-strip-types --test --test-isolation=none lib/filing.test.ts`.
6. After documented human sign-off, record evidence in `sourceNote`, set `lastVerified` to the review date (YYYY-MM-DD), mark only that guide verified and update its test expectation. Reset verification and the test when screens, rules or periods change.
