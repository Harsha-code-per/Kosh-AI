# Compliance module

The CA workbench includes **Compliance deadline calendar** at `/compliance/calendar` and **MSME 45-day payables tracker** at `/compliance/msme`. The calendar derives deadlines for 80 generated workbench clients. The tracker starts with 12 generated invoices. Both start on 18 November 2026 so the demo is reproducible. The tracker can change its assessment date and review the current or preceding financial-year end. Added invoices and the assessment date use browser session storage. Estimates and filters reset when the page reloads.

**Verify with your CA. Rules change by notification.**

## Rules used by the engines

| Obligation | Standard schedule or calculation | Input that controls applicability |
| --- | --- | --- |
| GSTR-1 | 11th of the following month for monthly filers, 13th of the following month after each quarter for QRMP | Filing frequency |
| IFF | 13th of the following month for months 1 and 2 of a quarter | QRMP and IFF enabled |
| GSTR-3B | 20th of the following month for monthly filers, 22nd or 24th of the following month after each quarter for QRMP | Filing frequency and QRMP state group |
| PMT-06 | 25th of the following month for months 1 and 2 of a quarter | QRMP |
| GSTR-7 and GSTR-8 | 10th of the following month | Independent applicability flags for GST TDS and e-commerce TCS |
| GSTR-9 | 31 December after the financial year ending 31 March | Annual-return applicability flag |
| Income-tax TDS deposit | 7th of the following month, with March deductions due 30 April | TDS applicability flag, ordinary non-government deductor schedule |
| Advance tax | 15 June, 15 September, 15 December and 15 March | Advance-tax applicability flag, ordinary four-instalment schedule |
| GST late fee, GSTR-1 and GSTR-3B | Nil ₹20/day (₹10 CGST + ₹10 SGST), capped at ₹500. Regular ₹50/day (₹25 + ₹25). Combined caps ₹2,000 up to ₹1.5 crore AATO, ₹5,000 over ₹1.5 crore through ₹5 crore, ₹10,000 above ₹5 crore | Return, nil status, prior-year AATO, due date and actual filing date |
| GST interest | 18% simple annual interest on net cash tax for GSTR-3B. Days start after the due date and include the payment date. Uses a 365-day denominator and rounds half up to a paise. GSTR-1 calculates only a fee | Net cash tax and payment date. The calculator defaults payment to the filing date |
| MSMED payment date | Acceptance plus 15 calendar days without a written agreement, or plus the agreed days capped at 45 with a written agreement. Payment on the due date is timely | Udyam status, supplier category, acceptance date and written credit term |
| Section 43B(h) | Screens Udyam-registered micro and small manufacturers and service providers. Flags invoices of the selected purchase FY that are still unpaid or paid late after that FY. Uses the full taxable value and estimates the tax effect at the supplied rate, default 25% | Invoice date assigns purchase FY. The acceptance date defaults to the invoice date. Due soon means 0–7 calendar days left |
| MSMED delayed-payment interest | Optional estimate using three times the supplied annual bank rate, default input 6.5%. Compounds at monthly anniversaries of the due date, with simple proration over days in a final partial rest. Rounds half up to a paise | Bank rate and the delay through payment or the assessment date. The demo applies it to taxable invoice value |

The calendar month refers to the month the obligation falls due. It groups obligations by date, form and filing period. Counts represent client obligations. The selected month controls the overdue count, while the upcoming counts use the reference date across months. This week runs from that date through Sunday, and the 30-day window includes that date. The generated GSTINs are in Maharashtra and the QRMP demo uses the 22nd group. The remaining applicability flags and IFF enrolment are generated demo inputs. The calendar has no filing completion records.

The tracker assumes a single full payment per invoice. Payments after the assessment date are treated as unpaid as of that date. An unpaid eligible invoice in the chosen FY counts provisionally if it remains unpaid at the cutoff, including when the statutory due date falls after 31 March. A payment made on or before the cutoff removes it from the income-tax estimate, even if paid late under the MSMED Act. A documented payment after the cutoff still clears the flag if it met the statutory deadline. Per-invoice tax estimates are rounded half up to a paise before summing.

## Boundaries and sources to check

- **GST calendar and extensions.** Compare the GST portal filing calendar and QRMP/IFF advisories with the applicable CBIC notification for the period, jurisdiction and taxpayer. Exemptions and late-fee waivers may differ by period and class. Standard dates are preserved on weekends and on caller-supplied holidays. The demo has no live notification feed or jurisdiction-specific holiday list.
- **GST fee and interest.** Check CGST Act sections 47 and 50, CGST Rule 88B and relevant notifications, including the Central Tax notifications 19/2021 and 20/2021 for the late-fee cap schedule. The model assumes a single filing date and full cash payment. Interest on excess or wrongly availed ITC is stored separately as an optional 24% reference marked disputed. Verify the applicable rate, utilisation trigger and period before using it.
- **Income-tax calendar.** Check Income-tax Rules rule 30 for TDS and Income-tax Act section 211 for advance tax. Government deductors, special TDS provisions and presumptive taxpayers can follow different schedules.
- **MSME assessment.** Check Income-tax Act section 43B(h), MSMED Act sections 2, 15 and 16, and current Udyam eligibility and trader guidance. Verify supplier classification and acceptance against actual records, including objections or deemed acceptance. The full taxable value, purchase-year attribution and year-end risk projection are modelling inputs. The indicative interest uses a fixed bank rate across the delay and a taxable-value basis. Verify the applicable bank rate history, amount payable and rest convention before calculating an actual liability.

## Historical rule coverage

`gstRuleAt` selects the documented GST rate change, e-invoice reporting threshold and return filing limit. The rules page uses the entered bill or return date to show the applicable version. The CA impact list and owner messages assess the sample records as of today. For the filing limit, the assessment date selects the rule and the return due date starts the three-year clock. Confirming rate or e-invoice impact requires sales tax classifications or annual turnover. Confirming return impact beyond the recorded period requires filing history.

| Caller | Date used and coverage |
| --- | --- |
| `gstDeadlines`, including registration calendars and cash forecasts | The filing period would determine which standard schedule applies. The baseline has no documented effective range or rule-specific source link. Period-specific extensions can still be supplied explicitly. |
| `lateFee` and `LateFeeCalculator` | Due, filing and payment dates measure the delay. The repo names the cap notifications and the interest provisions. It lacks effective periods and earlier values, so the calculator uses the same baseline for every date. The pre-filing estimate receives elapsed days only. |
| `financialYearEnd`, `msme43bh` and the MSME tracker | The invoice date assigns the purchase year. Acceptance and payment dates drive payment timing. These are financial-year and MSME/income-tax calculations with their own source references and no documented version history. The demo defaults are estimates. |
| `prepareGstr1` | Uses the ₹1 lakh B2C Large threshold documented from August 2024 (Notification 12/2024-Central Tax) and the B2B/B2C HSN split documented from the April 2025 return period. Rule-specific links and the earlier threshold and HSN layout are missing, so historical returns still use the current layout and threshold. |
| GST ledger and return totals | Tax comes from the recorded amounts or the rate supplied on the transaction. The versioned rate change identifies a schedule change and supplies no item-level rate table. |

The undated baselines in `COMPLIANCE_RULES` use `source: null` for unsourced values and null bounds for unknown effective dates. The references above are starting points for documenting historical versions.

## Updating a rule

1. Keep standard dates, slabs, rates and caps in [`lib/compliance/rules.ts`](../apps/ca-workbench-web/lib/compliance/rules.ts). Engine code interprets those constants. If a notification applies only to one period, keep the standard schedule and pass a scoped `extensions` list to `gstDeadlines`. Each entry takes `form`, `standardDate`, the new `date` and an optional `reference`. Supply only applicable overrides for a given taxpayer. If multiple entries match, the last one wins. Cross-month extensions appear in the new month.
2. Pass applicable holiday names keyed by date to `gstDeadlines`. Use the QRMP group and form applicability flags for each profile. Adjust the demo profiles and dates separately in [`demoData.ts`](../apps/ca-workbench-web/lib/compliance/demoData.ts).
3. Update the hand-computed expectations in [`compliance.test.ts`](../apps/ca-workbench-web/lib/compliance.test.ts) and any affected EN/HI/KN copy. From `apps/ca-workbench-web`, run `npm run typecheck` and `npm test`.
