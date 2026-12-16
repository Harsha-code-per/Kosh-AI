# Changes made from official sources (15 Dec 2026)

These are AI-assisted research results. Cholan checks each source URL before any scheme is marked `verified: true`.

| Where | Change | Source |
|---|---|---|
| `lib/schemes/catalog.ts` zed | Removed the manufacturing-only rule. ZED is open to all Udyam-registered MSMEs | https://zed.msme.gov.in/eligibility |
| `lib/schemes/catalog.ts` cgtmse | Added "not agriculture" and "turnover within ₹100 crore (micro or small)" rules | https://www.cgtmse.in/Home/VS/95, https://udyamregistration.gov.in/ |
| `lib/schemes/catalog.ts` stand-up-india | Added the greenfield (first-time enterprise) rule | https://www.standupmitra.in/Home/SUISchemes |
| `lib/filing/guides.ts` itr4 | New prerequisite: business income opts out of the default new regime only through Form 10-IEA, filed before the due date | incometax.gov.in "How to file ITR-4" manual |

## Gaps for the code (not changed yet)
- **44ADA:** the profile has no "specified profession" field, so a trader under ₹75 lakh shows 44ADA as likely. Proposal: add a yes/no profession question.
- **PMEGP:** this is for new units only, but the rules don't exclude existing ones. Proposal: add `yearsInBusiness lte 0` after Cholan confirms on the KVIC portal.
- **PM Vishwakarma:** the trade list, one member per family and the exclusion of government employees aren't in the profile. They are shown as text only.

## Karnataka schemes to consider (notes only, not researched yet)
Karnataka's state MSME and SC/ST entrepreneur schemes (KSFC, Karnataka Udyog Mitra and the department's SC/ST schemes). Cholan to suggest which ones apply, with official links.
