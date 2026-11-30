# Workbench exports

## Calendar files

Use **Add to calendar (.ics)** to download a UTF-8 file and import it into your calendar app. The Workbench creates the file in your browser. The file is a snapshot, so download it again when the dates or filters change. How an import handles an event with an existing ID depends on the calendar app.

- **Compliance calendar** downloads `kosh-deadlines-YYYY-MM.ics` for the selected month, client batch and form filters. Each date and form gets one all-day event with the applicable periods, date source, distinct client count and a one-day reminder. The agenda uses generated demo data and the file omits client names.
- **Notices** downloads `kosh-notices-YYYY-MM.ics` with all tracked notices that have an exportable reply due date. The filename month comes from the notice page’s as-of date. Each notice gets an all-day event and a three-day reminder. The file can include the notice type, reference, period and date source when available. It omits pasted notice text, GSTINs and amounts. Take care when importing notice references into a shared calendar.

The button is disabled when the filtered agenda is empty or the tracker has no exportable reply dates. A notice due on 31 December 9999 cannot be represented as an all-day event because the exclusive end would require a five-digit year. Calendar apps control whether imported reminders are honored. Verify deadlines with your CA.

## Print and PDF

Use **Print or save as PDF** on Books Statements, Ledgers, Journal and Summary, Reconcile, Compliance Calendar and MSME, Cash Forecast, and Vendors. The report shows its page title, the print date, the workspace and any source label supplied by the page. Use the browser’s **Save as PDF** destination to create a file. Paper size, browser headers and footers, and the save location are controlled by the print dialog.

Printing reflects the current view, including filters, the rows already loaded, and expanded details. Use **Show more** or expand relevant details before printing. Calendar printing covers the agenda. Cash Forecast printing covers the forecast and payment results. The input forms and editing controls stay on screen.
