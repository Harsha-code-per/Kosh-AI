# Cholan's tasks: verifying the data behind the new features

Branch for all of this: `feature/growth-pack`. Nothing here needs you to write code. We are adding three features to Kosh AI:

1. **Loan Readiness**: a score that tells an MSME what to fix before applying for a loan.
2. **Scheme Finder**: matches a client to government schemes, with the official portal link and a video explainer.
3. **Filing Guide**: screen-by-screen help for the Income Tax and GST portals with values to copy.

The code is being written by AI tools. **You are the human check.** An AI can get a threshold, a link or a portal step wrong, and a wrong tax or scheme fact hurts a real user. So every fact in the app is marked `verified: false` until you confirm it from the official source.

## Rules
- Use official sources only: the scheme's own `.gov.in` / `.nic.in` portal, the ministry page, the bank's or SIDBI's official page. A blog is not a source. Write down the URL you used.
- Never put a password, OTP, PAN or Aadhaar of a real person in any file. Use a dummy client.
- If the official page and our entry disagree, **the official page wins**. Fix our entry and note it.
- If you cannot confirm something, write `UNSURE` and why. Do not guess. We will show "check the official portal" for it.
- Do not commit to `main`. Put your files in `docs/data-from-cholan/` on branch `feature/growth-pack` and tell Lohith.

## Task 1: Scheme facts (start here, about 2 to 3 hours)
When the scheme engine is merged, `docs/SCHEMES.md` and `apps/ca-workbench-web/lib/schemes/catalog.ts` list about 12 schemes (Udyam, MUDRA, CGTMSE, PMEGP, Stand-Up India, PM Vishwakarma, PM SVANidhi, GST composition, 44AD, 44ADA, TReDS, ZED). For each scheme fill one row in `docs/data-from-cholan/schemes.csv` with these columns:

| column | what to write |
|---|---|
| scheme_id | the id used in `catalog.ts` |
| official_portal_url | the exact page where a person applies or registers (open it, make sure it loads) |
| who_is_eligible | copy the eligibility lines as the portal states them |
| key_limits | loan or subsidy limits, turnover or age limits, with the date you checked |
| documents_needed | the list the portal asks for |
| video_url_en / video_url_hi / video_url_kn | one YouTube explainer per language if one exists. Prefer the ministry, bank, DIC or SIDBI channel. The video must show the real portal steps and be recent (2024 or later). Paste the link, the channel name, and the length |
| checked_on | date |
| notes | anything the portal says that our rules in `catalog.ts` get wrong |

Also tell us about any scheme that is missing and that a small shop, a manufacturer or a service business in Karnataka would actually use (state schemes count, for example Karnataka's own MSME or SC/ST schemes).

## Task 2: Portal walkthrough notes for the Filing Guide (about 3 to 4 hours)
Write what the screens look like, so the AI does not invent steps. Use a dummy login or the test data the portal allows. For each flow write numbered steps: the menu path, the exact field or button label as it appears, and what a normal client would type there.
- Income Tax portal (incometax.gov.in): file ITR-1 and ITR-4 for the current assessment year, including choosing the regime and the 44AD / 44ADA section. Note which values come pre-filled and which the client must type.
- GST portal (gst.gov.in): GSTR-1 and GSTR-3B (monthly), IFF and quarterly GSTR-1 for QRMP, CMP-08 and GSTR-4 for composition. Note where the offline tool or JSON upload is used.
- For each flow: what is the most common mistake? What error message appears and what fixes it?
Save as `docs/data-from-cholan/itr4-steps.md`, `itr1-steps.md`, `gstr-steps.md`. Add screenshots if you like, but blur any personal data.

## Task 3: Hindi and Kannada review (about 1 hour per file, after each feature is merged)
Read the Hindi and Kannada text in `lib/loanText.ts`, `lib/schemesText.ts` and later `lib/filingText.ts`. Mark every sentence that is wrong, stiff, or uses a word a shopkeeper would not use. Write the better wording next to it. Use the words people actually say (for example "bill", "return", "GST").

## Task 4: Test clients (about 1 hour)
Write 5 made-up client profiles that look like real customers: a kirana shop, a small manufacturer, a freelancer on 44ADA, a street vendor, a woman-owned tailoring unit. Fields: entity type, sector, state, yearly turnover, employees, years in business, Udyam yes/no, GST type, owner category, whether they need a loan. We use them to check the Scheme Finder gives sensible answers, and you say which schemes each one should and should not see.

## Done means
- Every row in `schemes.csv` has an official URL and a checked date, or says `UNSURE` with a reason.
- You have told Lohith which Task 1 or Task 2 items changed our rules, so the code can be fixed before merge.

## Update 15 Dec: what was already pre-checked
An AI pass has already read the official pages for all 12 schemes and fixed what it found (the PMEGP link, the 44AD/44ADA/composition limits, the TReDS link). Open `apps/ca-workbench-web/lib/schemes/catalog.ts` and read each scheme's `sourceNote`. It says what was checked, what could not be opened, and what is still uncertain.

So your Task 1 is now **confirm or correct**, not start from scratch:
- Open each official page yourself and confirm the facts in `sourceNote`. Anything marked "snippet only", "could not be opened" or "unconfirmed" needs your eye first (Mudra, Stand-Up India continuation, PM Vishwakarma still open, ZED after March 2026, PMEGP after FY 2025-26).
- The 44AD and 44ADA entries need a CA's judgement: the Income-tax Act 2025 applies from 1 Apr 2026 and the section 58 text could not be read officially.
- Video links added so far are official channels only (SIDBI, KHADI INDIA, PIB, CBIC, RXIL, M1xchange). Upload dates are unknown. Please check each one is still correct and recent.
- We still need Kannada videos for every scheme, and Hindi for most. Anything you find on an official channel is welcome.
- The Scheme Finder can now prefill state, business type and GST type from a client record. Turnover, sector and owner details are still typed by hand.
