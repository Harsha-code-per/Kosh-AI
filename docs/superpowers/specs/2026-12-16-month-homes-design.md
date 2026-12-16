# Month homes for the CA and the business owner (#87, #88)

## Why
The mentor said Kosh doesn't come across well, and the CA screen ("Exception Matrix") reads like an analyst's report: 703 exceptions, a priority score of 198, a column headed "Rule 37 / RCM 3/2". A CA plans the day around the monthly GST cycle. The owner has four jobs: send bills, approve the tax amount, pay, give the OTP. Both screens should follow that, and both must work well on a phone.

## The month, as the screens follow it
1st–10th: the CA collects bills. 11th: GSTR-1. 14th: GSTR-2B arrives, so purchases are matched and suppliers chased. 15th–19th: tax is worked out, then the client approves, pays and gives the OTP. 20th: GSTR-3B.

## Approaches considered
- **A. To-do list plus stages (chosen).** "Do today" actions that each work on many clients at once, and a stage bar that filters the client list. Each row states its next step in words with one button. Handles 80+ clients and suits a phone.
- B. Kanban board: one column per stage. Looks good in a demo, but breaks down past about 20 clients and on a phone.
- C. Calendar-first: good for deadlines, but chasing bills and suppliers, where most of the time goes, fades into the background.

## CA home (`/clients`)
1. **Month strip:** the 11th, 14th and 20th marked, plus today, using the demo clock of 18 Nov 2026.
2. **Headline numbers:** GSTR-3B still to file, credit at risk (₹), waiting on clients, filed.
3. **Do today:** grouped actions with counts and one button each (remind clients for bills, chase suppliers, send tax amounts for approval, resend OTP requests, late GSTR-1s).
4. **Stage bar:** one segmented bar (single hue, light to dark as work progresses). Its legend chips filter the list.
5. **Client list:** cards on a phone, rows on a desktop. Each shows the stage, the next step in words, money and one button.

Stages: Waiting for bills → Matching with 2B → Ready for client → Waiting for client → Filed.

## Owner home (`/owner`)
One business (the demo owner), three languages, read-aloud, large touch targets:
1. **Send your bills:** how many the CA is waiting for, with a button to send a bill photo.
2. **Tax to pay by the 20th:** a three-bar breakdown (tax on sales − credit from suppliers = to pay), with credit at risk hatched inside "to pay" ("you pay this much less if suppliers file").
3. **Credit at risk:** which suppliers haven't filed, and a "remind them" button.
4. **Where your return is:** Your bills → CA checks → You approve → Filed.

## Rules
- Credit at risk = tax on bills that are MISSING_2B or MISMATCH, the same rule as the engine's `deferred_itc`.
- To pay = tax on sales − eligible credit. In the demo data, tax on sales is derived as to pay + eligible credit.
- Demo actions change on-screen state only and say so. Nothing is sent.
- Every new page still sits under `lib/access.ts`.

## Left out
Bulk checkboxes (the "Do today" and per-stage buttons cover batch work), a CA client-page checklist (next), and real WhatsApp sending from these buttons.
