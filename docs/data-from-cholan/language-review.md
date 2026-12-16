# Hindi and Kannada wording notes (AI-assisted, 15 Dec 2026)

**These are not a native-speaker sign-off.** They mark wording that reads as formal or bookish to a shopkeeper. Cholan, or a native reviewer, should accept or reject each one before anything changes. No text was changed in code.

## `lib/loanText.ts`
| key | now | suggestion | why |
|---|---|---|---|
| booksUpToDateMonths (hi) | अद्यतन खातों वाले महीने | बही-खाता अपडेट वाले महीने | "अद्यतन" is formal; shopkeepers say "अपडेट" |
| fix_books (hi) | पिछले 12 महीनों के खाते अद्यतन करें। | पिछले 12 महीनों का बही-खाता अपडेट करें। | same |
| shortfallWeeks (hi) | नकदी ऋणात्मक रहने वाले सप्ताह | जिन हफ़्तों में नकदी कम पड़ेगी | "ऋणात्मक" is maths language |
| caveat (hi) | यह स्कोर सांकेतिक है। | यह स्कोर सिर्फ़ अंदाज़ा है। | plainer |
| title / loan (hi) | ऋण | लोन (ऋण) | "लोन" is what people say |
| bankStatementMonths (kn) | ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳು | ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್ | common usage |

## `lib/schemesText.ts`
| key | now | suggestion | why |
|---|---|---|---|
| manufacturing (hi) | विनिर्माण | सामान बनाना (मैन्युफैक्चरिंग) | formal term |
| manufacturing (kn) | ಉತ್ಪಾದನೆ | ತಯಾರಿಕೆ | more everyday word |
| composition (kn) | ಸಂಯೋಜನಾ ಯೋಜನೆ | ಕಾಂಪೊಸಿಷನ್ ಯೋಜನೆ | shopkeepers and CAs use the English word; Hindi already does |
| subsidy (kn) | ಸಹಾಯಧನ | ಸಬ್ಸಿಡಿ (ಸಹಾಯಧನ) | both are used; keeping the familiar word helps |

## `lib/filingText.ts`
No meaning problems found. "बिक्री कर" for "3.1(a) output" may be read as the old Sales Tax. Suggest "बिक्री पर GST".

## New text added on this branch
The ITR-4 Form 10-IEA prerequisite (`lib/filing/guides.ts`) is new in Hindi and Kannada. Please review it.
