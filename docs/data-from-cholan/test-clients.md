# Test clients for the Scheme Finder

Five made-up clients (Karnataka, state code 29). They are encoded in `apps/ca-workbench-web/lib/schemes.test.ts`, and the test fails if a verdict changes.

| Client | Profile | Should see (likely) | Should not see (unlikely) |
|---|---|---|---|
| Kirana shop | Proprietor, trading, ₹40 lakh, 2 staff, 8 years, Udyam yes, regular GST, man aged 45, needs a loan | MUDRA, CGTMSE, GST composition, 44AD, TReDS, ZED | 44ADA (not a listed profession), PMEGP (not new), Udyam (already has it), Stand-Up India (not new, not woman/SC/ST), Vishwakarma, SVANidhi |
| Small manufacturer | Pvt Ltd, manufacturing, ₹12 crore, 25 staff, 6 years, Udyam yes, needs a loan | CGTMSE, TReDS, ZED | Udyam, 44AD, 44ADA (company), GST composition (over ₹1.5 crore), Vishwakarma, SVANidhi, Stand-Up India |
| 44ADA freelancer | Individual, services, ₹30 lakh, 3 years, no Udyam, no GST, no loan | Udyam, 44ADA | 44AD (listed profession), MUDRA, CGTMSE, PMEGP (no loan), SVANidhi, Vishwakarma, TReDS, ZED (no Udyam) |
| Street vendor | Individual, street vending, ₹3 lakh, 4 years, no Udyam, needs a loan | SVANidhi, Udyam, MUDRA | Vishwakarma, CGTMSE, TReDS, ZED, Stand-Up India |
| Woman-owned tailoring unit (new) | Proprietor, artisan (Tailor/Darzi is a Vishwakarma trade), ₹8 lakh, starting now, no Udyam, woman aged 34, needs a loan | Stand-Up India, PM Vishwakarma, MUDRA, Udyam, PMEGP | SVANidhi, CGTMSE, TReDS, ZED (need Udyam first) |

## Notes
- **44AD and 44ADA** depend on the "listed profession" question: the kirana shop answers no, the freelancer yes. Unanswered, both show as "check".
- **PMEGP** is for new units only, so the kirana shop no longer sees it.
- **Tailoring unit:** Stand-Up India loans start at ₹10 lakh, which may be more than a small tailoring unit needs. The verdict is still right.
