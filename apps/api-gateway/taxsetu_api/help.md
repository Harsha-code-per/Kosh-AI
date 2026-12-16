# Kosh AI help

The Ask Kosh knowledge base. Each `## ` section is one entry. `page:` ties it to a workbench address (`*` = any page)
`audience:` is `ca`, `owner` or `both`, and `keys:` adds search words, including Hindi, Kannada and Hinglish. Write for a shop owner or a CA, in plain words.
Only state what the app does or shows. No API paths, settings or internal names.
Optional `hi:` and `kn:` lines provide short owner answers when the model is unavailable.

## What Kosh AI is
page: *
audience: both
keys: about, kosh, what is this, what can you do, help, features, app, product, क्या है, मदद, सुविधाएं, ಏನು, ಸಹಾಯ, ವೈಶಿಷ್ಟ್ಯಗಳು, kya hai, madad
Kosh AI helps small Indian businesses and their CAs with GST and bookkeeping. It reads supplier bills, matches your purchase register with GSTR-2B, finds missing or mismatched supplier invoices, reminds suppliers, tracks deadlines, MSME payments and cash, turns a simple notebook of money in and out into proper accounts, and prepares Tally entries for your approval. It explains figures in English, Hindi and Kannada. A person always approves: Kosh AI never files a return, pays tax or sends anything to Tally without your approval.

## What Kosh AI never does
page: *
audience: both
keys: file return, pay tax, submit, otp, safe, automatic, never, filing, दाखिल, भुगतान, ओटीपी, सुरक्षित, ಸಲ್ಲಿಸು, ಪಾವತಿ, ಒಟಿಪಿ, file kar do, pay kar do
Kosh AI never files a return, never pays tax, never logs in to the GST or income tax portal and never asks for your OTP. It prepares drafts, checks and explanations. You or your CA review them and file on the official portal with your own login and OTP. Nothing reaches your Tally until you approve it. Answers are explanations, not tax or legal advice.

## Privacy and your data
page: *
audience: both
keys: privacy, data, safe, secure, gstin, pan, aadhaar, masked, photo, who sees, निजता, डेटा, सुरक्षा, सुरक्षित, गोपनीयता, ಗೌಪ್ಯತೆ, ಡೇಟಾ, ಭದ್ರತೆ, ಸುರಕ್ಷಿತ
Before any AI call, Kosh AI replaces GSTIN, PAN, Aadhaar, phone, e-mail, UPI, IFSC and bank account numbers with placeholders and puts them back on our server afterwards. Bill photos are read on our server, so the photo itself is not sent to an AI provider. A photo that cannot be read is refused and nothing is sent. Saving to your account is off by default on each page that offers it; when you turn it on, the data is stored in your workspace and visible only to your signed-in users. The Privacy page has the full details.

## Demo data and the sandbox
page: *
audience: both
keys: demo, sample, fake, generated, sandbox, real, test data, नमूना, डेमो, ಮಾದರಿ, ಡೆಮೊ, sample data
The demo workspace uses generated data: the 80 clients, suppliers, deadlines and amounts are not real businesses. The banner "Sandbox data. This console cannot file returns." reminds you of this. Several pages also offer "Use sample files" or worked examples so you can try a feature without your own files.

## Using Ask Kosh
page: *
audience: both
keys: ask kosh, assistant, chatbot, voice, speak, listen, read aloud, language, hindi, kannada, बोलें, सुनें, भाषा, ಮಾತನಾಡು, ಕೇಳು, ಭಾಷೆ
Ask Kosh answers questions about the figures on the screen you are viewing and about how Kosh AI works. Tap a suggested question or type your own. Use the microphone button to speak, Listen to hear an answer, or switch on "Read answers aloud". It answers in the language chosen for the workbench (English, Hindi or Kannada). Each answer shows the figures or help sections it used. If something is not on the screen or in the Kosh AI help, it says so instead of guessing.

## Signing in and roles
page: *
audience: ca
keys: sign in, login, demo admin, account, sign up, role, owner, ca, clerk, logout, sign out, लॉगिन, साइन इन, खाता, ಲಾಗಿನ್, ಖಾತೆ
Open Sign in and choose "Demo admin" to try the workbench with one click, or sign up for your own workspace. Owners and accountants (CAs) can approve and change books; a clerk can add entries. Sign out is at the bottom of the sidebar. Your session lasts for the browser tab.

## Finding your way around
page: *
audience: both
keys: navigate, menu, sidebar, commands, ctrl k, search pages, where, find page, कहाँ, मेनू, खोजें, ಎಲ್ಲಿ, ಮೆನು, ಹುಡುಕು
The sidebar groups the workbench into Overview, Compliance, Cash and funding, Accounting, Tally and Insights. Press Ctrl K (or choose Commands) to find the pages you can open. On a phone the sidebar opens from the menu button. Most report pages have "Print or save as PDF".

## Clients and the Exception Matrix
page: /clients
audience: ca
keys: clients, exception matrix, dashboard, priority, score, work queue, ready to file, exceptions, portfolio, ग्राहक, प्राथमिकता, ग्राहकों, ಗ್ರಾಹಕರು, ಆದ್ಯತೆ, grahak
The Clients page (Exception Matrix) shows every client in one place for the chosen reporting period: how many clients there are, how many are ready to file, how many have exceptions and the total number of exceptions. The priority score is exceptions × 10 plus up to 30 points for how close the due date is, so the client needing attention first is at the top. Filter the work queue by Ready to File, Pending Vendor 2B Responses, Rule 37 / RCM Adjustments Needed or Cash Shortfall Alerts, search by name or GSTIN, and open a client to see its invoices.

## A client record
page: /clients/
audience: ca
keys: client record, client detail, invoices, reconciliation, net gst payable, readiness, tally xml, export, ग्राहक रिकॉर्ड, ಗ್ರಾಹಕ ದಾಖಲೆ
A client record shows the client's net GST payable, reporting period and due date, open exceptions and readiness. The reconciliation table compares each invoice in the purchase register with GSTR-2B: Exact match, Invoice typo (near match), Tax mismatch or Missing in 2B. "Verify with server" rechecks the demo invoices with the Kosh engine. "Export Tally XML" creates a file from the purchase register; review ledger names and import it into a test company first. Clients approve and file themselves.

## Importing your data
page: /import
audience: ca
keys: import, upload, gstr-2b json, purchase register, csv, tally export, busy, zoho, excel, sample files, आयात, अपलोड, ಆಮದು, ಅಪ್ಲೋಡ್, upload kaise
Import data compares a detailed GSTR-2B JSON (downloaded from the GST portal) with your purchase register exported as CSV from Tally, Busy, Zoho or Excel. Choose the return period and your GSTIN, drop both files (up to 10 MB each) or choose "Use sample files", then select "Run reconciliation". The files stay in your browser tab; Kosh AI receives only the invoice rows, your GSTIN and the period. Turning on "Save this to my account" stores the results in your workspace.

## GSTR-2B match
page: /reconcile
audience: ca
keys: gstr-2b match, match 2b, reconcile, reconciliation, match, mismatch, missing, near match, only in gstr-2b, मिलान, मेल, ಹೊಂದಾಣಿಕೆ, milan
GSTR-2B match shows the result of your import: Exact matches, Near matches (for example a typing difference in the invoice number), Differences in value or tax, invoices Missing in 2B (your supplier has not filed them yet) and invoices Only in GSTR-2B (not in your register). Missing and mismatched invoices put input tax credit at risk, so follow up with those suppliers. If nothing is shown yet, import a GSTR-2B file and a purchase register first.

## What GST is
page: *
audience: both
keys: gst, goods and services tax, tax on sales, जीएसटी, वस्तु एवं सेवा कर, ಜಿಎಸ್ಟಿ, ಸರಕು ಮತ್ತು ಸೇವಾ ತೆರಿಗೆ, gst kya hai, gst enu
GST (Goods and Services Tax) is India's tax on the supply of goods and services. A registered business collects GST on its sales, pays GST on its purchases, sets the GST paid on purchases (input tax credit) against the GST collected, and pays the difference to the government through its returns, such as GSTR-1 and GSTR-3B. Your CA can confirm the rates and rules that apply to your business.

## What GSTR-2B is
page: *
audience: both
keys: gstr-2b, gstr2b, 2b, auto drafted, supplier filed, government record, सरकारी रिकॉर्ड, ಸರ್ಕಾರಿ ದಾಖಲೆ, 2b kya hai
hi: GSTR-2B में वे बिल हैं जो आपके सप्लायर ने GST पोर्टल पर दर्ज किए हैं। इस सूची के बिलों को अपने खरीद के बिलों से मिलाएँ। कोई बिल गायब हो या रकम अलग हो, तो अपने CA से जाँच कराएँ।
kn: GSTR-2B ಪಟ್ಟಿಯಲ್ಲಿ ನಿಮ್ಮ ಪೂರೈಕೆದಾರರು GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಿದ ಬಿಲ್‌ಗಳಿವೆ. ಈ ಪಟ್ಟಿಯ ಬಿಲ್‌ಗಳನ್ನು ನಿಮ್ಮ ಖರೀದಿ ಬಿಲ್‌ಗಳ ಜೊತೆ ಹೋಲಿಸಿ. ಬಿಲ್ ಕಾಣದಿದ್ದರೆ ಅಥವಾ ಮೊತ್ತ ಬೇರೆ ಇದ್ದರೆ, ನಿಮ್ಮ CA ಅವರಿಂದ ಪರಿಶೀಲಿಸಿಕೊಳ್ಳಿ.
GSTR-2B is a list of bills your suppliers reported to the GST portal. To check a match, compare the bills on that list with your own purchase bills. If one is missing or the amounts differ, ask your CA to help check it.

## Input tax credit (ITC)
page: *
audience: both
keys: itc, input tax credit, input credit, eligible itc, deferred itc, credit, इनपुट टैक्स क्रेडिट, आईटीसी, क्रेडिट, ಇನ್ಪುಟ್ ತೆರಿಗೆ ಕ್ರೆಡಿಟ್, ಐಟಿಸಿ
Input tax credit is the GST you paid on purchases that you can set against the GST you collect on sales. In Kosh AI, eligible ITC is credit backed by a matching GSTR-2B record; deferred or at-risk ITC belongs to invoices that are missing from GSTR-2B or do not match. Check what you can claim with your CA.

## GST returns: GSTR-1 and GSTR-3B
page: *
audience: both
keys: gstr-1, gstr-3b, gstr1, gstr3b, return, monthly return, iff, qrmp, pmt-06, रिटर्न, ರಿಟರ್ನ್, return kab
GSTR-1 reports your sales invoices and GSTR-3B is the summary return where you pay the tax due. Businesses in the QRMP scheme file quarterly and may use IFF and PMT-06 in the months between. The Deadlines page lists these forms with their dates for each client. Dates change by government notification, so confirm with your CA.

## Deadlines calendar and late fees
page: /compliance/calendar
audience: both
keys: deadlines, due date, calendar, overdue, late fee, interest, penalty, ics, reminder, समय सीमा, अंतिम तारीख, देर से, जुर्माना, ಗಡುವು, ಕೊನೆಯ ದಿನಾಂಕ, ದಂಡ, last date
The Deadlines page shows each client's GST, TDS and advance tax due dates by month: due this week, overdue and the next 30 days. Filter by client batch (Monthly or QRMP) and by form, and use "Add to calendar (.ics)" to put the dates in your own calendar. The late fee and interest calculator estimates the GSTR-3B or GSTR-1 late fee per day (with its cap) and interest at 18% a year on the net cash tax, from the due date, filing date and payment date you enter. Verify with your CA, as rules change by notification.

## GST notices
page: /compliance/notices
audience: both
keys: notice, gst notice, asmt-10, drc-01, reg-03, reply, scrutiny, show cause, नोटिस, जवाब, ನೋಟಿಸ್, ಉತ್ತರ, notice aaya
The GST notice assistant helps you understand a notice. Paste the notice text (or load a synthetic ASMT-10, DRC-01 or REG-03 example) and select "Analyse notice" to identify the form, see the reply deadline and get a checklist for preparing a response. The analysis runs in your browser and the pasted text is not uploaded. Add a notice to the tracker to follow its due date. Kosh AI never files or sends a reply; you or your CA submit it on the GST portal.

## MSME 45-day payments (Section 43B(h))
page: /compliance/msme
audience: owner
keys: msme, 45 days, 43b(h), 43bh, micro small, supplier payment, udyam supplier, disallowance, एमएसएमई, 45 दिन, ಎಂಎಸ್ಎಂಇ, 45 ದಿನ
Under Section 43B(h), a payment owed to a micro or small enterprise supplier must be made within the agreed time, and no later than 45 days (15 days if there is no written agreement); an amount still unpaid at the year-end can be disallowed as an expense for that year. The MSME payments page lists supplier invoices with their due date and status (paid on time, paid late, due soon, overdue) and shows the amount at risk of disallowance and its estimated tax effect. Add your own supplier invoices or try the demo list. Verify with your CA.

## Vendor risk
page: /vendors
audience: ca
keys: vendor risk, supplier risk, itc at risk, reliable, watch, high risk, chase supplier, filing reliability, सप्लायर, जोखिम, ಪೂರೈಕೆದಾರ, ಅಪಾಯ, supplier chase
Vendor risk ranks your suppliers by the input tax credit at risk from their missing or mismatched GSTR-2B invoices. Each supplier gets a filing reliability score out of 100 and a tier: Reliable, Watch or High risk. Open "Clients affected" to see which clients depend on them, and use "Chase" to remind the supplier to file.

## Supplier reminders and WhatsApp
page: *
audience: ca
keys: reminder, whatsapp, chase, supplier message, remind supplier, supplier not filed, nahi dala, file nahi kiya, bill nahi aaya, याद दिलाना, व्हाट्सऐप, ನೆನಪಿಸು, ವಾಟ್ಸಾಪ್, yaad dilao
When a supplier's invoice is missing from GSTR-2B, the GSTR-2B match results include a drafted reminder asking that supplier to file it. You copy or send it yourself; nothing goes out automatically. Kosh AI also has a WhatsApp bill-photo flow: an owner sends a bill photo and gets back a checked summary to approve or hold for the CA.

## Government schemes
page: /schemes
audience: both
keys: scheme, schemes, government scheme, yojana, mudra, udyam, subsidy, loan scheme, योजना, सरकारी योजना, ಯೋಜನೆ, ಸರ್ಕಾರಿ ಯೋಜನೆ, sarkari yojana
The scheme finder suggests government schemes to check, such as Udyam registration and PM Mudra Yojana, from your business structure, activity, state, turnover, employees, years in business and registrations. Answer what you know and leave the rest as "Not sure"; each scheme is marked likely, to check or unlikely, with what to check, the steps and a link to the official portal. Results are indicative: confirm eligibility on the official portal. Kosh AI does not apply on your behalf.

## Filing guide (income tax and GST)
page: /filing
audience: ca
keys: filing guide, itr, itr-4, itr-1, sugam, sahaj, 44ad, 44ada, presumptive, income tax return, how to file, आयकर, रिटर्न कैसे भरें, ಆದಾಯ ತೆರಿಗೆ, file kaise kare
The filing guide walks you step by step through a return on the official portal, such as ITR-4 (Sugam) for presumptive income under section 44AD or 44ADA, or ITR-1 (Sahaj), and GST returns. Enter your own figures and it shows what to check on each portal screen and common mistakes to avoid. Kosh AI never logs in or files; check every value and submit the return yourself, and ask a CA about cases outside the guide, such as capital gains, foreign assets or audits.

## 13-week cash forecast
page: /cash/forecast
audience: owner
keys: cash forecast, cash flow, shortfall, lowest balance, 13 week, opening balance, buffer, नकदी, कैश फ्लो, कमी, ನಗದು, ಕೊರತೆ, cash kam
The cash forecast projects money in and out week by week for 13 weeks from your opening balance, receivables, supplier bills and fixed payments such as taxes. It shows the lowest balance, the first week with a shortfall and the total shortfall. If cash runs short, it suggests discounting a receivable invoice and shows the cash raised, its cost and the balance with the plan. Change the assumptions to try your own figures.

## Invoice discounting (TReDS)
page: /cash/discounting
audience: owner
keys: invoice discounting, treds, discount, receivable, early payment, financing, net proceeds, बिल डिस्काउंटिंग, ಇನ್ವಾಯ್ಸ್ ಡಿಸ್ಕೌಂಟಿಂಗ್
The discounting estimator shows what you would receive if you sold an unpaid customer invoice early, for example on a TReDS platform. Enter the invoice value, the days left to payment, the annual discount rate and fees; it shows the net proceeds, the cash arrival date, the total cost and the effective annual cost, with each calculation step. Compare "wait for payment" with "discount now". Figures are indicative and Kosh AI does not arrange financing.

## Loan readiness
page: /cash/loan-readiness
audience: owner
keys: loan, loan readiness, credit score, bank loan, eligibility, borrow, लोन, कर्ज, ऋण, ಸಾಲ, loan milega
Loan readiness gives an indicative score out of 100 from records a lender usually looks at: books, GST filing regularity, bank-visible cash flow, cash-flow stability, income tax history, tax and MSME compliance, business track record and repayment record. Enter your business details and it shows the score, its parts and the steps that would raise it most, with the points each adds. The score is indicative and Kosh AI does not arrange loans.

## Notebook: books from a notebook
page: /books
audience: ca
keys: notebook, books, single entry, cash book, convert, accounts, bookkeeping, make my books, बही, हिसाब, खाता, ಲೆಕ್ಕ, ಪುಸ್ತಕ, hisab kitab
Notebook turns a simple record of money in and money out (single entry, like the notebook you already keep) into proper accounts: where the money went, your profit, and what you own and owe. Choose who keeps the books (a business, an individual, or a club or charity), the period and where you stood at the start, add your lines, then select "Make my proper books". You can try a worked example first. Nothing is filed or sent anywhere; sending to Tally is a separate choice that needs your approval.

## Book reports: summary, statements, ledgers, journal and checks
page: /books/
audience: ca
keys: summary, statements, profit and loss, balance sheet, capital, net worth, income and expenditure, receipts and payments, ledgers, trial balance, journal, checks, मुनाफा, बैलेंस शीट, ಲಾಭ, ಬ್ಯಾಲೆನ್ಸ್ ಶೀಟ್
After you convert your notebook, the Accounting pages show the results. Summary gives the main figures at a glance. Statements has the profit and loss account (or income and expenditure for a club, or savings for an individual) and the balance sheet. Ledgers and trial balance shows each account and whether debits equal credits. Journal lists every double-entry line. Checks flags anything that needs a look. If a page is empty, convert your notebook first.

## My books
page: /books/saved
audience: ca
keys: my books, saved books, save books, close period, void, history, सहेजें, ಉಳಿಸು
My books keeps your books over time in your workspace. Save the converted books, add lines later, close a period and start the next one. Changing figures, voiding, closing, starting a period and staging for Tally need the owner or accountant role. A closed book is read-only.

## Tally Assistant: entries in plain words
page: /tally
audience: ca
keys: tally, voucher, entry, tally entry, bill photo, supplier bill, read bill, plain words, टैली, वाउचर, एंट्री, ಟ್ಯಾಲಿ, ವೋಚರ್, tally entry kaise
The Tally Assistant turns a sentence such as "Paid 25000 rent to Sharma by cheque yesterday" into a draft Tally entry, with an explanation of each side. You can also send a supplier bill photo or paste its text and select "Read this bill"; check every figure before adding it. Drafts go to Approvals. Nothing reaches your Tally until you approve it.

## Bank statement import
page: /tally/bank
audience: ca
keys: bank statement, bank import, csv, narration, categorise, ledger suggestion, बैंक स्टेटमेंट, ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್ಮೆಂಟ್, bank statement upload
Upload a bank statement as a CSV (up to 500 KB) with Date, Narration, Debit and Credit columns, or use the sample statement. Kosh AI suggests a ledger (category) for each row; check each row, and use "Remember this payee" so the same category is used next time. Ready rows can be added to your approval batch.

## Tally approvals
page: /tally/approvals
audience: both
keys: approvals, approve, stage, batch, send to tally, review and send, debit credit, स्वीकृति, मंजूरी, ಅನುಮೋದನೆ, approve kaise
Approvals is where you review entries before they reach Tally. The batch shows the number of entries and the debit and credit totals, which must match. Stage the batch for approval; once the owner or accountant approves it, your Tally bridge posts it within about a minute and the status changes to "Posted to Tally". Enter your company name in Tally setup before you download or send.

## Tally setup
page: /tally/setup
audience: ca
keys: tally setup, company name, ledgers, business type, state, setup file, xml, payee alias, सेटअप, ಸೆಟಪ್
Tally setup asks for your business type (trader, service or manufacturer), your state and the exact company name in Tally. It suggests ledgers grouped the way Tally organises them, explains what each means, and lets you download a setup file (XML) or send the setup to your Tally. Changing these details does not change entries already drafted.

## Connecting Tally (the bridge)
page: /tally/connection
audience: ca
keys: tally connection, bridge, connect tally, pairing code, port 9000, http port, revoke, कनेक्ट, ಸಂಪರ್ಕ, tally connect
A bridge is a small program on your Tally computer that collects only the entries you approve. In Tally, open F1 Help > Settings > Advanced Configuration, turn on the HTTP port 9000 and keep your company open. Set your company name, create a pairing code on this page, pair the bridge with it and keep the bridge running. You can revoke a bridge at any time.

## Owner view: your GST status
page: /owner
audience: owner
keys: owner, owner view, gst status, shop owner, my status, listen, tax to pay, मालिक, मेरी स्थिति, ಮಾಲೀಕ, ನನ್ನ ಸ್ಥಿತಿ, mera status
The Owner view explains a business's GST status in plain sentences in English, Hindi or Kannada: when the return is due, how many supplier bills are missing from the government record or have a different amount, the cash ledger position and the tax to pay this month. Select Listen to hear each line. Kosh AI never files a return; you or your CA file it with your own OTP.

## Approving a bill photo
page: /owner/approve
audience: owner
keys: approve bill, bill photo, snap bill, photo, camera, hold for ca, बिल फोटो, बिल मंजूर, ಬಿಲ್ ಫೋಟೋ, bill photo kaise
Take or choose a photo of a supplier bill (JPG, PNG or WebP, up to 5 MB) or paste its words, then select "Read this bill". Kosh AI reads the supplier, GSTIN, date, amounts and tax on our server, checks the GSTIN and totals, and explains the bill in your language. Approve it or hold it for your CA. If a field is unclear, it asks a person to check instead of guessing. Nothing posts to Tally or files a return without your approval.

## Impact model
page: /impact
audience: ca
keys: impact, savings, hours saved, fees saved, capacity, roi, बचत, समय बचत, ಉಳಿತಾಯ
The Impact page is a model, not a measured result. From the hours an owner spends on paperwork, the accountant's fee per filing, filings a year and the share of sorting that arrives done, it estimates owner hours saved, accountant effort saved and how many more clients one accountant can carry. Change the inputs to see your own scenario.

## Audit trail
page: /audit
audience: both
keys: audit, audit trail, history, log, hash chain, verify chain, who did what, इतिहास, लॉग, ಲೆಕ್ಕಪರಿಶೋಧನೆ, ಇತಿಹಾಸ
The audit trail lists recorded actions in your workspace, such as reconciliations, books saved or closed and Tally batches staged, approved and posted, with the time and the role of the person. "Verify chain now" checks the hash chain, which detects changes to recorded entries or gaps between them. It does not prove the recorded information was true.
