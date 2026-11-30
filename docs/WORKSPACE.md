# Save to your account

Account saving is off by default. Each feature has its own **Save this to my account** toggle. The saved copy belongs to the signed-in tenant workspace and is available there to Owner, CA and Clerk users.

| Where | What the workspace stores |
| --- | --- |
| Import, Reconciliation, or Vendors under My data | The latest successful reconciliation, including invoice numbers, amounts, supplier names, GSTINs, the return period and the results. Original files stay in the browser tab. Reconciliation sends normalized rows to the API for comparison. |
| GST notices tracker | Tracked notice details such as references, periods and deadlines. Pasted notices and checklist progress stay in the tab. |
| MSME supplier invoices | Invoices you add, including supplier details, dates, terms and amounts. Assessment settings and demo invoices are excluded. |
| Cash forecast, under Assumptions | Forecast assumptions and whether the suggested plan is applied. |

If a saved copy differs from the one in the tab, **Use saved copy** loads it and **Keep this tab** saves the tab's version. Turning the toggle off pauses account saving. **Delete saved copy** removes the server copy and turns the toggle off for that feature. The server keeps copies until deletion. Signing out clears the browser's saving preferences and tab data for these features.

The frontend checks the JSON body against a 1.9 MB limit before uploading. The API allows up to 2,097,152 bytes per document and 100 documents per kind. The workbench uses one document per feature. If a reconciliation is too large to save to the account, it remains usable in the tab.
