# Changes made from official sources (15–16 Dec 2026)

These are AI-assisted research results. Cholan checks each source URL before any scheme is marked `verified: true`.

| Where | Change | Source |
|---|---|---|
| `lib/schemes/catalog.ts` zed | Removed the manufacturing-only rule. ZED is open to all Udyam-registered MSMEs | https://zed.msme.gov.in/eligibility |
| `lib/schemes/catalog.ts` cgtmse | Added "not agriculture" and "turnover within ₹100 crore (micro or small)" rules | https://www.cgtmse.in/Home/VS/95, https://udyamregistration.gov.in/ |
| `lib/schemes/catalog.ts` stand-up-india | Added the greenfield (first-time enterprise) rule | https://www.standupmitra.in/Home/SUISchemes |
| `lib/filing/guides.ts` itr4 | New prerequisite: business income opts out of the default new regime only through Form 10-IEA, filed before the due date | incometax.gov.in "How to file ITR-4" manual |
| `lib/schemes/catalog.ts` 44ad, 44ada | New yes/no "listed profession" question. Yes allows 44ADA and rules out 44AD; no does the opposite | https://www.incometax.gov.in/iec/foportal/help/e-filing-itr4-form-sugam-faq |
| `lib/schemes/catalog.ts` pmegp | Added the new-unit rule (16 Dec 2026) | https://www.kvic.gov.in/kvicres/update/pmegp/New%20PMEGP%20guidelines.pdf |
| `lib/schemes/catalog.ts` mudra | Added "not agriculture" and "turnover within ₹10 crore (micro enterprise)" rules. The turnover test is a proxy because investment is not in the profile; Mudra is for micro units (16 Dec 2026) | https://www.mudra.org.in/ (unreachable 15 Dec 2026), https://udyamregistration.gov.in/ (micro ceiling from 1 Apr 2025) — **unconfirmed** |
| `lib/schemes/catalog.ts` gst-composition | Added a rule that the business must be registered for GST (regular or composition), because an unregistered person cannot opt in without registering first (16 Dec 2026) | CBIC composition flyer / https://www.gst.gov.in/ (CMP-02 opt-in) |
| `lib/filingText.ts`, `lib/loanText.ts` | Fixed Hindi/Kannada meaning errors (16 Dec 2026): `filingText` `output` ("sales tax" → "GST on sales"), `compositionTurnoverPaise` ("sales" → "turnover"), Hindi `disclaimer` ("profit on selling property" → "capital gains"); `loanText` Kannada `bankStatementMonths` and `fix_bankVisibility` ("bank account details" → "bank statement"). Wording-only suggestions are listed in `docs/data-from-cholan/language-review.md` | Translation fix; no scheme fact changed |
| `docs/data-from-cholan/test-clients.md`, `lib/schemes.test.ts` | Expanded the five test clients to assert the verdict for all 12 schemes; this exposed and fixed the MUDRA and GST-composition filter gaps above (16 Dec 2026) | Internal test data |

## Gaps for the code (not changed yet)
- **PM Vishwakarma:** the trade list, one member per family and the exclusion of government employees aren't in the profile. They are shown as text only.
- **GST composition:** the services ceiling (₹50 lakh) and special-category state limits are not tested; the filter uses the ₹1.5 crore goods ceiling for all sectors.
- **MUDRA:** investment is not collected, so the ₹10 crore turnover test can still include a small unit with turnover below ₹10 crore or exclude a micro unit above it. Confirm the micro test against the official guidelines.
- **CGTMSE:** investment is not collected; the size test uses only the turnover ceiling.

## Karnataka schemes to consider (notes only, not researched yet)
Karnataka's state MSME and SC/ST entrepreneur schemes (KSFC, Karnataka Udyog Mitra and the department's SC/ST schemes). Cholan to suggest which ones apply, with official links.
