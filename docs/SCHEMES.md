# Scheme review checklist

Use one row in your review notes per scheme. The entries live in `apps/ca-workbench-web/lib/schemes/catalog.ts`. Search by name and start with `sourceNote`.

- [ ] Open the portal. Confirm who runs it, whether applications are open and which year the rules cover. Save the official guideline link, date and relevant page number.
- [ ] Compare the summary, each condition and the three to five steps with the guideline. Check amounts, age boundaries, exceptions, documents and who submits the application.
- [ ] Try one eligible example and one excluded example. “Likely” means every listed condition passed. One failed condition gives “unlikely”. Missing details otherwise give “check”. Flag any misleading result, especially where several alternatives qualify. Ask the team to change the filter if necessary.
- [ ] Read the English, Hindi and Kannada together. Check that numbers and qualifications agree. Play any proposed short video and record its title, link and language. Leave videos empty if unsure.
- [ ] To add a scheme, send the team the same details, a unique short ID and a category (registration, loan, subsidy, tax or training). Start with `verified: false` and `lastVerified: null`. The team converts rupees to paise by multiplying by 100.
- [ ] Record unresolved questions in `sourceNote`. Only after review, ask the team to save the evidence there, set `verified: true` and record the review date in `lastVerified` as YYYY-MM-DD. Return changed or expired entries to unverified status.

The seed test expects all entries to be unverified. Ask the team to update that assertion with the first approved entry.
