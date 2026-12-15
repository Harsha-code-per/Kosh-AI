# Growth features

Three features are being added to the Kosh AI workbench on branch `feature/growth-pack` to help micro-enterprises and their CAs prepare for credit, find relevant government schemes and navigate tax portals:

1. **Loan Readiness** (`/cash/loan-readiness`)
2. **Scheme Finder** (`/schemes`)
3. **Filing Guide** (`/filing`)

All three are indicative aids. Kosh AI does not arrange or provide loans, apply for schemes, log into government portals or file returns.

---

## 1. Loan Readiness (`/cash/loan-readiness`)

**What it does.** Calculates an indicative 0–100 readiness score from a business's records, compliance and cash-flow inputs, shows per-factor meters and lists the highest-impact fixes first. The screen is trilingual (English, Hindi and Kannada) and starts with pre-filled demo values badged as demo data until edited.

**Who it is for.** MSME owners preparing to approach a bank or NBFC for working-capital or term credit, and CAs reviewing what records a client should clean up before applying.

**How the logic works.** The scoring function `readiness()` in `apps/ca-workbench-web/lib/loan/readiness.ts` normalises inputs with `normalise()` and scores eight weighted factors summing to 100 points:

| Factor | Weight | How points are calculated |
|---|---:|---|
| Records and books (`books`) | 20 | Proportional to months with up-to-date books in the last 12 months (`0–12`). |
| GST filing regularity (`gst`) | 15 | If GST-registered, proportional to months with on-time GST returns in the last 12 months (`0–12`); `0` if not registered. |
| Bank-visible cash flow (`bankVisibility`) | 15 | Up to `8` points for months of available bank statements (`0–12`), plus up to `7` points for the share of sales received via UPI or bank transfer (`0–100%`). |
| Cash-flow stability (`cashStability`) | 15 | Proportional to weeks without a negative cash balance in a 13-week forecast (`13 - shortfallWeeks`, where `shortfallWeeks` is `0–13`). |
| Income tax history (`incomeTax`) | 10 | Proportional to years with income tax returns filed in the last 3 years (`0–3`). |
| Tax and MSME compliance (`hygiene`) | 10 | Up to `6` points reduced by `1` per overdue MSME supplier bill past the 45-day s.43B(h) limit (floored at `0`), plus `2` points for Udyam registration and `2` points for GST registration. |
| Business track record (`trackRecord`) | 10 | `2` points per year in business, capped at `5` years. |
| Repayment record (`repayment`) | 5 | `5` points for `on_time`, `2` points for `none` (no history), `0` points for `late`. |

Annual turnover (`annualTurnoverPaise`) is collected for context only and does not affect the score. Each factor is marked `good` (at least 75% of its max), `ok` (at least 50% of its max) or `weak`. The total score maps to one of three bands: `ready` (75 or above), `almost` (50–74) or `notYet` (below 50). Any factor below its maximum generates an action item sorted by recoverable points descending (and if `gstRegistered` is false, the GST fix prompts the user to check whether GST registration applies rather than assuming they must register).

**Honest limits.**
* The score is indicative only; lenders apply their own underwriting, collateral, CIBIL and sector rules.
* Kosh AI does not arrange loans, broker credit or submit applications.
* The initial values on `/cash/loan-readiness` are demo data (`apps/ca-workbench-web/lib/loan/demoData.ts`) and are badged as demo until changed.

---

## 2. Scheme Finder (`/schemes`)

**What it does.** Matches a business profile against a catalogue of central government registration, loan, subsidy, tax and training schemes, and presents each scheme with its summary, steps, official portal link and explainer video slots in English, Hindi and Kannada.

**Who it is for.** Micro-enterprise owners and CAs checking which government programmes, credit guarantees or presumptive tax options might fit a client's size, sector, entity type and owner profile.

**How the logic works.** The matcher `matchSchemes()` in `apps/ca-workbench-web/lib/schemes/match.ts` evaluates each scheme's `rules` against the business profile (`entity`, `sector`, `stateCode`, `annualTurnoverPaise`, `employees`, `yearsInBusiness`, `udyamRegistered`, `gstScheme`, `ownerWoman`, `ownerScSt`, `ownerAge`, `needsLoan`). Every rule evaluates to passed, failed or unknown (when the profile field is missing or blank), producing one of three verdicts:

* **Likely (`likely`)**: every listed rule passed (no failed rules and no unknown rules).
* **Check (`check`)**: no rule failed, but one or more rules could not be evaluated because profile details are missing.
* **Unlikely (`unlikely`)**: at least one listed rule failed.

Results are sorted in the order `likely`, `check`, `unlikely`. A helper (`missingFields()`) ranks missing profile fields for `check` schemes by how often a single missing field is decisive. The starter catalogue (`apps/ca-workbench-web/lib/schemes/catalog.ts`) contains 12 entries: `udyam`, `mudra`, `cgtmse`, `pmegp`, `stand-up-india`, `pm-vishwakarma`, `pm-svanidhi`, `gst-composition`, `44ad`, `44ada`, `treds` and `zed`.

**Honest limits.**
* Verdicts are indicative only; final eligibility depends on official scheme guidelines, active intake windows and lender or portal checks.
* Every entry in `catalog.ts` starts with `verified: false` and `lastVerified: null`, and is badged in the UI as being verified ("check the official portal").
* Kosh AI does not apply for any scheme on the user's behalf.

---

## 3. Filing Guide (`/filing`)

**What it does.** Provides a screen-by-screen portal companion for the Income Tax portal (ITR-1 and ITR-4) and the GST portal (GSTR-1, GSTR-3B, CMP-08 and GSTR-4), showing the portal path, exact field or button labels, values to copy from the business's records and common mistakes to avoid. (Under active development in `lib/filing/` and `app/filing/`.)

**Who it is for.** Small business owners filing with a CA or self-filing on `incometax.gov.in` or `gst.gov.in`, and junior CA staff checking portal steps.

**How the logic works.** The guide maps each return type to numbered portal steps and highlights which figures come pre-filled on the portal versus which figures the user copies from their books or GST summaries, alongside common validation errors and fixes.

**Honest limits.**
* Portal layouts, menu labels and statutory rules change; steps must be checked against the live portal for the relevant assessment year or return period.
* Kosh AI never logs into `incometax.gov.in` or `gst.gov.in`, never stores portal passwords or OTPs, and never files a return.

---

## How to add or verify data

All scheme rules, portal steps and trilingual copy require human verification against official `.gov.in`, `.nic.in`, ministry, bank or SIDBI sources before being marked verified.

* **Scheme catalogue checklist:** Follow [`docs/SCHEMES.md`](SCHEMES.md) when reviewing or adding entries in `apps/ca-workbench-web/lib/schemes/catalog.ts`. New entries start with `verified: false` and `lastVerified: null`, store rupee thresholds in paise (multiply by 100), and only move to `verified: true` with a `YYYY-MM-DD` `lastVerified` date and `sourceNote` evidence after human review.
* **Verification tasks and portal notes:** Follow [`docs/CHOLAN_TASKS.md`](CHOLAN_TASKS.md) for the structured verification workflow on `feature/growth-pack` under `docs/data-from-cholan/`:
  * `schemes.csv` for verified official URLs, eligibility lines, limits, documents and explainer videos.
  * `itr4-steps.md`, `itr1-steps.md` and `gstr-steps.md` for real-portal walkthrough notes and common error messages.
  * Trilingual wording review for `apps/ca-workbench-web/lib/loanText.ts`, `apps/ca-workbench-web/lib/schemesText.ts` and `lib/filingText.ts`.
  * Five dummy test client profiles to sanity-check Scheme Finder verdicts.
