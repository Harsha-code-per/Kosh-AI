# Test clients for the Scheme Finder

Five fictional clients used by `apps/ca-workbench-web/lib/schemes.test.ts`. Every client is in Karnataka (state code 29). The test asserts the verdict for **all 12 schemes** in `lib/schemes/catalog.ts`; if a filter change alters any verdict, the test fails.

## Profiles

| Client | Entity | Sector | State | Annual turnover | Employees | Years in business | Udyam | GST type | Owner category | Age | Loan need | Listed profession |
|---|---|---|---|---:|---:|---:|---|---|---|---:|---|---|
| Kirana shop | Sole proprietorship | Trading | Karnataka (29) | ₹40,00,000 | 2 | 8 | Yes | Regular | Man, not SC/ST | 45 | Yes | No |
| Small manufacturer | Private limited company | Manufacturing | Karnataka (29) | ₹12,00,00,000 | 25 | 6 | Yes | Regular | Man, not SC/ST | 50 | Yes | Not answered |
| 44ADA freelancer | Individual | Services | Karnataka (29) | ₹30,00,000 | 0 | 3 | No | Unregistered | Man, not SC/ST | 29 | No | Yes |
| Street vendor | Individual | Street vending | Karnataka (29) | ₹3,00,000 | 0 | 4 | No | Unregistered | Man, not SC/ST | 38 | Yes | Not answered |
| Woman-owned tailoring unit (new) | Sole proprietorship | Artisan (tailoring / Darzi) | Karnataka (29) | ₹8,00,000 | 3 | 0 | No | Unregistered | Woman, not SC/ST | 34 | Yes | Not answered |

## Expected verdicts

Legend: **Likely** = every rule passed; **Check** = at least one answer is missing; **Unlikely** = at least one rule failed.

| Scheme | Kirana shop | Small manufacturer | 44ADA freelancer | Street vendor | Tailoring unit (new) |
|---|---|---|---|---|---|
| Udyam registration | Unlikely | Unlikely | Likely | Likely | Likely |
| PM Mudra Yojana | Likely | Unlikely | Unlikely | Likely | Likely |
| CGTMSE credit guarantee | Likely | Likely | Unlikely | Unlikely | Unlikely |
| PMEGP | Unlikely | Unlikely | Unlikely | Unlikely | Likely |
| Stand-Up India | Unlikely | Unlikely | Unlikely | Unlikely | Likely |
| PM Vishwakarma | Unlikely | Unlikely | Unlikely | Unlikely | Likely |
| PM SVANidhi | Unlikely | Unlikely | Unlikely | Likely | Unlikely |
| GST composition scheme | Likely | Unlikely | Unlikely | Unlikely | Unlikely |
| Presumptive taxation 44AD | Likely | Unlikely | Unlikely | Check | Check |
| Presumptive taxation 44ADA | Unlikely | Unlikely | Likely | Check | Check |
| TReDS invoice financing | Likely | Likely | Unlikely | Unlikely | Unlikely |
| MSME ZED certification | Likely | Likely | Unlikely | Unlikely | Unlikely |

## Why these answers

- **Udyam:** the four unregistered clients see "Likely"; the kirana shop and manufacturer already have Udyam, so registration is "Unlikely".
- **MUDRA:** the filter checks a loan need, a non-farm activity and turnover within ₹10 crore as a micro-enterprise proxy. The small manufacturer is at ₹12 crore, so it is excluded. The freelancer has no loan need, so it is excluded.
- **GST composition:** the filter requires GST registration (regular or composition). The three unregistered clients are excluded even though their turnover is below ₹1.5 crore.
- **44AD / 44ADA:** the vendor and tailoring unit did not answer the listed-profession question, so both schemes show "Check". The freelancer's "Yes" makes 44ADA likely and 44AD unlikely. The kirana shop's "No" makes 44AD likely and 44ADA unlikely. The private limited company cannot use either.
- **PMEGP / Stand-Up India:** the kirana shop (8 years), manufacturer (6 years) and vendor (4 years) are existing units, so PMEGP and Stand-Up India are unlikely. The tailoring unit is new (0 years) and woman-owned, so both are likely.
- **PM Vishwakarma:** only the artisan tailoring unit sees "Likely". Tailoring (Darzi) is on the official trade list.
- **CGTMSE / TReDS / ZED:** CGTMSE needs Udyam, a loan need and turnover within ₹100 crore; TReDS and ZED need Udyam. The three unregistered clients fail Udyam. The freelancer also has no loan need.

## Known gaps (not tested by the profile)

- PM Vishwakarma's full 18-trade list, one-member-per-family rule and exclusion of government employees are not fields in the profile; the finder tests only "artisan" and age 18+.
- Stand-Up India loans start at ₹10 lakh; the profile has no loan-amount field.
- CGTMSE's micro/small test uses the ₹100 crore turnover ceiling only; investment is not collected.
- GST composition's services ceiling (₹50 lakh) and special-category state limits are not tested; the filter uses the ₹1.5 crore goods ceiling for all sectors.
- MUDRA's micro test uses the ₹10 crore turnover proxy because investment is not collected and mudra.org.in could not be opened on 15 Dec 2026. The Udyam micro ceiling from 1 Apr 2025 is ₹2.5 crore investment and ₹10 crore turnover.
