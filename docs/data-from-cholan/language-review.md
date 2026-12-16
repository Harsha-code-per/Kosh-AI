# Hindi and Kannada wording review (AI-assisted, 16 Dec 2026)

This is a review, not a native-speaker sign-off. It covers every key in `lib/loanText.ts`, `lib/schemesText.ts` and `lib/filingText.ts`, including the client-picker strings added to `schemesText.ts` (`pickClient`, `enterManually`, `fromClientRecord`, `clientHint`).

Clear meaning errors were fixed in code (seven rows below). Every other item is a wording suggestion for Cholan or a native reviewer to accept or reject; no other code text was changed.

## Fixed in code

| file | key | before | after | why |
|---|---|---|---|---|
| `lib/filingText.ts` | `output` (hi) | 3.1(a) बिक्री कर | 3.1(a) बिक्री पर GST | "बिक्री कर" is the old sales tax. GSTR-3B 3.1(a) is output GST on outward supplies. |
| `lib/filingText.ts` | `output` (kn) | 3.1(a) ಮಾರಾಟ ತೆರಿಗೆ | 3.1(a) ಮಾರಾಟದ ಮೇಲಿನ GST | "ಮಾರಾಟ ತೆರಿಗೆ" is sales tax; the field is output GST. |
| `lib/filingText.ts` | `compositionTurnoverPaise` (hi) | लागू बिक्री | लागू कारोबार | "बिक्री" is sales; turnover is "कारोबार" (used in the turnover fields). |
| `lib/filingText.ts` | `compositionTurnoverPaise` (kn) | ಅನ್ವಯಿಸುವ ಮಾರಾಟ | ಅನ್ವಯಿಸುವ ವಹಿವಾಟು | "ಮಾರಾಟ" is sales; turnover is "ವಹಿವಾಟು". |
| `lib/filingText.ts` | `disclaimer` (hi) | ... संपत्ति बेचने पर लाभ, विदेशी संपत्ति ... | ... पूँजीगत लाभ (कैपिटल गेन्स), विदेशी संपत्ति ... | "संपत्ति बेचने पर लाभ" covers only property sales; "capital gains" also includes shares and other assets. |
| `lib/loanText.ts` | `bankStatementMonths` (kn) | ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳು ಲಭ್ಯವಿರುವ ತಿಂಗಳುಗಳು | ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಲಭ್ಯವಿರುವ ತಿಂಗಳುಗಳು | "ಖಾತೆ ವಿವರಗಳು" means account details; a bank statement is "ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್". |
| `lib/loanText.ts` | `fix_bankVisibility` (kn) | 12 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ ... | 12 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಇಟ್ಟುಕೊಳ್ಳಿ ... | Same reason: the English source says "bank statements". |

## Suggestions for a native reviewer

### `lib/loanText.ts` — Hindi

| key | now | suggestion | why |
|---|---|---|---|
| title | ऋण की तैयारी | लोन की तैयारी | "ऋण" is formal; shopkeepers say "लोन". |
| caveat | यह स्कोर सांकेतिक है। Kosh AI ऋण की व्यवस्था नहीं करता। | यह स्कोर सिर्फ़ अंदाज़ा है। Kosh AI लोन नहीं कराता। | "सांकेतिक" and "व्यवस्था" are formal. |
| booksUpToDateMonths | अद्यतन खातों वाले महीने (पिछले 12 में) | अपडेट किए हुए खातों वाले महीने (पिछले 12 में) | "अद्यतन" is bookish. |
| shortfallWeeks | नकदी ऋणात्मक रहने वाले सप्ताह (13 सप्ताह के पूर्वानुमान में) | जिन हफ़्तों में नकदी कम पड़ेगी (13 हफ़्ते का अंदाज़ा) | "ऋणात्मक" and "पूर्वानुमान" are maths/formal language. |
| bankStatementMonths | बैंक स्टेटमेंट कितने महीनों के उपलब्ध हैं | कितने महीनों के बैंक स्टेटमेंट हैं | Simpler word order. |
| repaymentHistory | ऋण चुकौती का रिकॉर्ड | लोन चुकाने का रिकॉर्ड | "ऋण" and "चुकौती" are formal. |
| incomeTax | आयकर का रिकॉर्ड | इनकम टैक्स का रिकॉर्ड | What people actually say. |
| hygiene | कर और MSME अनुपालन | टैक्स और MSME नियमों का पालन | "अनुपालन" is formal. |
| fix_books | पिछले 12 महीनों के खाते अद्यतन करें। | पिछले 12 महीनों का हिसाब अपडेट करें। | "अद्यतन" is bookish. |
| fix_gstRegistration | जाँचें कि आपके कारोबार पर GST पंजीकरण लागू है या नहीं और ज़रूरत होने पर रिटर्न समय पर दाखिल करें। | देखें कि आपके कारोबार पर GST रजिस्ट्रेशन ज़रूरी है या नहीं और ज़रूरत होने पर रिटर्न समय पर दाखिल करें। | "लागू" and "पंजीकरण" are formal. |
| fix_hygiene | MSME आपूर्तिकर्ताओं के बकाया बिल चुकाएँ और जाँचें कि आपके कारोबार के लिए कौन से उद्यम और GST पंजीकरण लागू हैं। | MSME आपूर्तिकर्ताओं के बकाया बिल चुकाएँ और जाँचें कि आपके कारोबार पर कौन-सा उद्यम और GST रजिस्ट्रेशन लागू है। | Simpler and singular. |
| fix_cashStability | ग्राहकों से बकाया भुगतान माँगें और नकदी की कमी वाले हफ़्तों के लिए बजट बनाएँ। | ग्राहकों से बकाया भुगतान माँगें और जिन हफ़्तों में पैसे कम पड़ें, उनके लिए बजट बनाएँ। | Plainer. |
| fix_trackRecord | कारोबार के पाँच साल पूरे होने तक तारीख़ वाले रिकॉर्ड सँभालें। | पाँच साल का कारोबार पूरा होने तक तारीख डालकर रिकॉर्ड रखें। | Plainer. |
| fix_repayment | मौजूदा ऋण की बकाया किस्तें समय पर चुकाएँ और हर भुगतान का प्रमाण रखें। | मौजूदा लोन की बकाया किस्तें समय पर चुकाएँ और हर भुगतान का प्रमाण रखें। | "ऋण" is formal. |

### `lib/loanText.ts` — Kannada

`bankStatementMonths` and `fix_bankVisibility` were fixed in code (see the top table).

| key | now | suggestion | why |
|---|---|---|---|
| caveat | ಈ ಅಂಕ ಸೂಚಕ ಮಾತ್ರ. Kosh AI ಸಾಲದ ವ್ಯವಸ್ಥೆ ಮಾಡುವುದಿಲ್ಲ. | ಈ ಅಂಕ ಸುಮ್ಮನೆ ಅಂದಾಜು. Kosh AI ಸಾಲ ಕೊಡಿಸುವುದಿಲ್ಲ. | "ಸೂಚಕ" and "ವ್ಯವಸ್ಥೆ" are formal. |
| booksUpToDateMonths | ಲೆಕ್ಕಪುಸ್ತಕಗಳು ನವೀಕೃತವಾಗಿರುವ ತಿಂಗಳುಗಳು (ಕಳೆದ 12ರಲ್ಲಿ) | ಲೆಕ್ಕಪುಸ್ತಕ ಅಪ್ಡೇಟ್ ಆಗಿರುವ ತಿಂಗಳುಗಳು (ಕಳೆದ 12ರಲ್ಲಿ) | "ನವೀಕೃತ" is formal. |
| shortfallWeeks | ನಗದು ಶಿಲ್ಕು ಸೊನ್ನೆಗಿಂತ ಕಡಿಮೆ ಇರುವ ವಾರಗಳು (13 ವಾರಗಳ ಮುನ್ಸೂಚನೆಯಲ್ಲಿ) | ನಗದು ಕೈಯಲ್ಲಿ ಇಲ್ಲದ ವಾರಗಳು (13 ವಾರಗಳ ಅಂದಾಜಿನಲ್ಲಿ) | "ಶಿಲ್ಕು" and "ಸೊನ್ನೆಗಿಂತ ಕಡಿಮೆ" are formal. |
| repaymentHistory | ಸಾಲ ಮರುಪಾವತಿಯ ದಾಖಲೆ | ಸಾಲ ತೀರಿಸಿದ ದಾಖಲೆ | "ಮರುಪಾವತಿ" is formal. |
| gst | GST ರಿಟರ್ನ್ ಸಲ್ಲಿಕೆಯ ನಿಯಮಿತತೆ | GST ರಿಟರ್ನ್ ಸರಿಯಾಗಿ ಸಲ್ಲಿಸಿದ್ದೀರಾ | "ನಿಯಮಿತತೆ" is formal. |
| bankVisibility | ಬ್ಯಾಂಕ್ ದಾಖಲೆಯಲ್ಲಿ ಕಾಣುವ ನಗದು ಹರಿವು | ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಕಾಣುವ ಹಣದ ಹರಿವು | "ನಗದು ಹರಿವು" is technical. |
| cashStability | ನಗದು ಹರಿವಿನ ಸ್ಥಿರತೆ | ಹಣದ ಹರಿವು ಸ್ಥಿರವಾಗಿರುವುದು | Plainer. |
| hygiene | ತೆರಿಗೆ ಮತ್ತು MSME ಅನುಸರಣೆ | ತೆರಿಗೆ ಮತ್ತು MSME ನಿಯಮ ಪಾಲನೆ | "ಅನುಸರಣೆ" is formal. |
| fix_books | ಕಳೆದ 12 ತಿಂಗಳ ಲೆಕ್ಕಪುಸ್ತಕಗಳನ್ನು ನವೀಕರಿಸಿ. | ಕಳೆದ 12 ತಿಂಗಳ ಲೆಕ್ಕಪುಸ್ತಕ ಅಪ್ಡೇಟ್ ಮಾಡಿ. | Common usage. |
| fix_gstRegistration | ನಿಮ್ಮ ವ್ಯವಹಾರಕ್ಕೆ GST ನೋಂದಣಿ ಅನ್ವಯಿಸುತ್ತದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ಸಮಯಕ್ಕೆ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿ. | ನಿಮ್ಮ ವ್ಯಾಪಾರಕ್ಕೆ GST ನೋಂದಣಿ ಬೇಕೇ ಎಂದು ನೋಡಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ಸಮಯಕ್ಕೆ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿ. | Simpler. |
| fix_cashStability | ಗ್ರಾಹಕರ ಬಾಕಿ ಪಾವತಿಗಳನ್ನು ನೆನಪಿಸಿ ಮತ್ತು ನಗದು ಕೊರತೆಯ ವಾರಗಳಿಗೆ ಬಜೆಟ್ ರೂಪಿಸಿ. | ಗ್ರಾಹಕರ ಬಾಕಿ ಪಾವತಿಗಳನ್ನು ನೆನಪಿಸಿ ಮತ್ತು ನಗದು ಕೊರತೆ ಇರುವ ವಾರಗಳಿಗೆ ಬಜೆಟ್ ಮಾಡಿ. | "ರೂಪಿಸಿ" is formal. |
| fix_incomeTax | ಕಳೆದ ಮೂರು ವರ್ಷಗಳ ಆದಾಯ ತೆರಿಗೆ ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ ಮತ್ತು ಯಾವ ಬಾಕಿ ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಬಹುದು ಎಂದು ಪರಿಶೀಲಿಸಿ. | ಕಳೆದ ಮೂರು ವರ್ಷದ ಆದಾಯ ತೆರಿಗೆ ರಿಟರ್ನ್ ಜಮಾ ಮಾಡಿ ಮತ್ತು ಯಾವ ಬಾಕಿ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಬಹುದು ಎಂದು ನೋಡಿ. | "ಸಂಗ್ರಹಿಸಿ" and "ಪರಿಶೀಲಿಸಿ" are formal. |
| fix_hygiene | MSME ಪೂರೈಕೆದಾರರ ಗಡುವು ಮೀರಿದ ಬಿಲ್‌ಗಳನ್ನು ಪಾವತಿಸಿ ಮತ್ತು ನಿಮ್ಮ ವ್ಯವಹಾರಕ್ಕೆ ಅನ್ವಯಿಸುವ ಉದ್ಯಮ್ ಹಾಗೂ GST ನೋಂದಣಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. | MSME ಪೂರೈಕೆದಾರರ ಗಡುವು ಮೀರಿದ ಬಿಲ್‌ಗಳನ್ನು ಪಾವತಿಸಿ ಮತ್ತು ನಿಮ್ಮ ವ್ಯಾಪಾರಕ್ಕೆ ಯಾವ ಉದ್ಯಮ್ ಮತ್ತು GST ನೋಂದಣಿ ಬೇಕು ನೋಡಿ. | Simpler. |
| fix_repayment | ಈಗಿರುವ ಸಾಲದ ಬಾಕಿಯನ್ನು ಸಮಯಕ್ಕೆ ಪಾವತಿಸಿ ಮತ್ತು ಪ್ರತಿ ಪಾವತಿಯ ಪುರಾವೆಯನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ. | ಈಗಿರುವ ಸಾಲದ ಬಾಕಿ ಸಮಯಕ್ಕೆ ತೀರಿಸಿ ಮತ್ತು ಪ್ರತಿ ಪಾವತಿಯ ಪುರಾವೆ ಇಟ್ಟುಕೊಳ್ಳಿ. | "ಪಾವತಿಸಿ" is formal. |
| fix_trackRecord | ಐದು ವರ್ಷಗಳ ವ್ಯವಹಾರ ಅನುಭವವನ್ನು ಗಳಿಸುವಾಗ ದಿನಾಂಕವಿರುವ ವ್ಯವಹಾರ ದಾಖಲೆಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ. | ಐದು ವರ್ಷದ ವ್ಯಾಪಾರ ಪೂರೈಸುವವರೆಗೆ ದಿನಾಂಕ ಹಾಕಿ ವ್ಯಾಪಾರದ ದಾಖಲೆ ಇಟ್ಟುಕೊಳ್ಳಿ. | Plainer. |

### `lib/schemesText.ts` — Hindi

This includes the client-picker strings (`pickClient`, `enterManually`, `fromClientRecord`, `clientHint`).

| key | now | suggestion | why |
|---|---|---|---|
| likely | संभवतः पात्र | शायद पात्र | "संभवतः" is formal. |
| check | पात्रता जाँचें | पात्रता देखें | Simpler. |
| unlikely | पात्रता की संभावना कम | शायद पात्र नहीं | Plainer. |
| unverified | सत्यापन जारी है, आधिकारिक पोर्टल पर जाँचें | जाँच चल रही है, सरकारी पोर्टल पर देखें | "सत्यापन" and "आधिकारिक" are formal. |
| portal | आधिकारिक पोर्टल खोलें | सरकारी पोर्टल खोलें | What people say. |
| why | यह योजना क्यों उपयुक्त है | यह योजना आपके लिए क्यों सही है | "उपयुक्त" is formal. |
| disclaimer | यह केवल संकेत है। आवेदन से पहले आधिकारिक पोर्टल पर पात्रता जाँचें। Kosh AI आपकी ओर से आवेदन नहीं करता। | यह सिर्फ़ अंदाज़ा है। आवेदन से पहले सरकारी पोर्टल पर पात्रता देखें। Kosh AI आपकी ओर से आवेदन नहीं करता। | Plainer. |
| clientHint | कारोबार की रकम, काम का प्रकार और मालिक की जानकारी खुद भरें। | कारोबार का टर्नओवर, काम और मालिक की जानकारी खुद भरें। | "रकम" is ambiguous for turnover; "टर्नओवर" is the field's word. |
| resultsCount | {likely} में पात्रता संभव, {check} की जाँच बाकी, {unlikely} में पात्रता की संभावना कम | {likely} शायद पात्र, {check} की जाँच बाकी, {unlikely} शायद पात्र नहीं | Plainer. |
| sharpen | बेहतर नतीजों के लिए ये विवरण भरें | बेहतर नतीजों के लिए ये जानकारी भरें | "विवरण" is formal. |
| entity | व्यवसाय का कानूनी स्वरूप | कारोबार किस तरह का है | Simpler. |
| sector | व्यवसाय का काम | कारोबार क्या है | Simpler. |
| specifiedProfession | क्या काम सूची वाला पेशा है (डॉक्टर, वकील, सीए, इंजीनियर, आर्किटेक्ट, तकनीकी सलाहकार, इंटीरियर डिज़ाइनर)? | क्या आपका काम सूची में आने वाला पेशा है (डॉक्टर, वकील, सीए, इंजीनियर, आर्किटेक्ट, तकनीकी सलाहकार, इंटीरियर डिज़ाइनर)? | Grammar. |
| gstScheme | जीएसटी पंजीकरण का प्रकार | GST रजिस्ट्रेशन किस तरह का है | Common speech. |
| ownerScSt | क्या मालिक अनुसूचित जाति या जनजाति से हैं? | क्या मालिक SC/ST से हैं? | Common speech. |
| needsLoan | क्या व्यवसाय को ऋण चाहिए? | क्या कारोबार को लोन चाहिए? | Common speech. |
| proprietorship | एकल स्वामित्व | प्रोप्राइटरशिप (एक मालिक) | Common speech. |
| llp | सीमित देयता साझेदारी (एलएलपी) | LLP (सीमित देयता साझेदारी) | Common speech. |
| individual | व्यक्ति | इंडिविजुअल | Common speech. |
| manufacturing | विनिर्माण | सामान बनाना (मैन्युफैक्चरिंग) | "विनिर्माण" is formal. |
| agri_allied | कृषि और संबद्ध गतिविधियाँ | खेती और उससे जुड़े काम | Simpler. |
| composition | कंपोज़िशन | कंपोजिशन | Spelling; both are understood. |
| unregistered | अपंजीकृत | GST रजिस्टर्ड नहीं | Common speech. |
| wholeNumberError | शून्य या उससे बड़ी पूर्ण संख्या लिखें। | 0 या उससे बड़ी पूरी संख्या लिखें। | Simpler. |
| numberError | शून्य या धनात्मक संख्या लिखें। | 0 या उससे बड़ी संख्या लिखें। | "धनात्मक" is maths language. |
| steps | आवेदन के चरण | आवेदन कैसे करें | Plainer. |
| lastVerified | पिछला सत्यापन {date} | आखिरी बार जाँचा {date} | Plainer. |
| loan | ऋण | लोन | What people say. |
| training | प्रशिक्षण | ट्रेनिंग | What people say. |

### `lib/schemesText.ts` — Kannada

| key | now | suggestion | why |
|---|---|---|---|
| likely | ಅರ್ಹರಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ | ಅರ್ಹರಾಗಬಹುದು | Simpler. |
| check | ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ | ಅರ್ಹತೆ ನೋಡಿ | Simpler. |
| unlikely | ಅರ್ಹರಾಗುವ ಸಾಧ್ಯತೆ ಕಡಿಮೆ | ಅರ್ಹರಾಗುವುದಿಲ್ಲ (ಬಹುಶಃ) | Plainer. |
| unverified | ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ, ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ನೋಡಿ | ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ, ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ನೋಡಿ | "ಅಧಿಕೃತ" is formal. |
| portal | ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ | ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ | What people say. |
| why | ಈ ಯೋಜನೆ ಏಕೆ ಹೊಂದುತ್ತದೆ | ಈ ಯೋಜನೆ ನಿಮಗೆ ಏಕೆ ಸರಿ | Simpler. |
| disclaimer | ಇದು ಸೂಚನೆ ಮಾತ್ರ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ. Kosh AI ನಿಮ್ಮ ಪರವಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. | ಇದು ಅಂದಾಜು ಮಾತ್ರ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಹತೆ ನೋಡಿ. Kosh AI ನಿಮ್ಮ ಪರವಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. | Plainer. |
| clientHint | ವಹಿವಾಟು, ಉದ್ಯಮದ ಚಟುವಟಿಕೆ ಮತ್ತು ಮಾಲೀಕರ ವಿವರಗಳನ್ನು ನೀವೇ ಭರ್ತಿ ಮಾಡಿ. | ವಹಿವಾಟು, ವ್ಯಾಪಾರ ಮತ್ತು ಮಾಲೀಕರ ವಿವರ ನೀವೇ ಭರ್ತಿ ಮಾಡಿ. | Simpler. |
| resultsCount | {likely}ರಲ್ಲಿ ಅರ್ಹತೆ ಸಾಧ್ಯ, {check} ಪರಿಶೀಲಿಸಬೇಕು, {unlikely}ರಲ್ಲಿ ಅರ್ಹತೆಯ ಸಾಧ್ಯತೆ ಕಡಿಮೆ | {likely} ಅರ್ಹರಾಗಬಹುದು, {check} ನೋಡಬೇಕು, {unlikely} ಅರ್ಹರಾಗುವುದಿಲ್ಲ | Plainer. |
| sharpen | ಹೆಚ್ಚು ಸೂಕ್ತ ಯೋಜನೆಗಳನ್ನು ಕಾಣಲು ಈ ವಿವರಗಳನ್ನು ತುಂಬಿ | ಉತ್ತಮ ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಈ ವಿವರ ತುಂಬಿ | Simpler. |
| entity | ಉದ್ಯಮದ ಕಾನೂನು ಸ್ವರೂಪ | ವ್ಯಾಪಾರದ ಪ್ರಕಾರ | Simpler. |
| sector | ಉದ್ಯಮದ ಚಟುವಟಿಕೆ | ವ್ಯಾಪಾರ ಏನು | Simpler. |
| specifiedProfession | ಕೆಲಸವು ಪಟ್ಟಿಯಲ್ಲಿರುವ ವೃತ್ತಿಯೇ (ವೈದ್ಯರು, ವಕೀಲರು, ಸಿಎ, ಎಂಜಿನಿಯರ್, ಆರ್ಕಿಟೆಕ್ಟ್, ತಾಂತ್ರಿಕ ಸಲಹೆಗಾರ, ಇಂಟೀರಿಯರ್ ಡಿಸೈನರ್)? | ನಿಮ್ಮ ಕೆಲಸ ಪಟ್ಟಿಯಲ್ಲಿರುವ ವೃತ್ತಿಯೇ (ವೈದ್ಯರು, ವಕೀಲರು, ಸಿಎ, ಎಂಜಿನಿಯರ್, ಆರ್ಕಿಟೆಕ್ಟ್, ತಾಂತ್ರಿಕ ಸಲಹೆಗಾರ, ಇಂಟೀರಿಯರ್ ಡಿಸೈನರ್)? | Grammar. |
| gstScheme | ಜಿಎಸ್‌ಟಿ ನೋಂದಣಿಯ ವಿಧ | GST ನೋಂದಣಿ ಪ್ರಕಾರ | Common speech. |
| ownerScSt | ಮಾಲೀಕರು ಪರಿಶಿಷ್ಟ ಜಾತಿ ಅಥವಾ ಪಂಗಡಕ್ಕೆ ಸೇರಿದವರೇ? | ಮಾಲೀಕರು SC/STಗೆ ಸೇರಿದವರೇ? | Common speech. |
| needsLoan | ಉದ್ಯಮಕ್ಕೆ ಸಾಲ ಬೇಕೇ? | ವ್ಯಾಪಾರಕ್ಕೆ ಸಾಲ ಬೇಕೇ? | Common speech. |
| proprietorship | ಏಕಮಾಲೀಕತ್ವ | ಪ್ರೊಪ್ರೈಟರ್‌ಶಿಪ್ (ಒಬ್ಬ ಮಾಲೀಕ) | Common speech. |
| llp | ಸೀಮಿತ ಹೊಣೆಗಾರಿಕೆಯ ಪಾಲುದಾರಿಕೆ (ಎಲ್‌ಎಲ್‌ಪಿ) | LLP (ಸೀಮಿತ ಹೊಣೆಗಾರಿಕೆ ಪಾಲುದಾರಿಕೆ) | Common speech. |
| individual | ವ್ಯಕ್ತಿ | ಇಂಡಿವಿಜುಯಲ್ | Common speech. |
| manufacturing | ಉತ್ಪಾದನೆ | ತಯಾರಿಕೆ | More everyday. |
| agri_allied | ಕೃಷಿ ಮತ್ತು ಸಂಬಂಧಿತ ಚಟುವಟಿಕೆಗಳು | ಕೃಷಿ ಮತ್ತು ಅದಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಕೆಲಸ | Simpler. |
| composition | ಸಂಯೋಜನಾ ಯೋಜನೆ | ಕಾಂಪೊಸಿಷನ್ | Shopkeepers and CAs use the English word. |
| unregistered | ನೋಂದಾಯಿಸಿಲ್ಲ | GST ನೋಂದಣಿ ಇಲ್ಲ | Common speech. |
| wholeNumberError | ಸೊನ್ನೆ ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಪೂರ್ಣ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ. | 0 ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಪೂರ್ಣ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ. | Simpler. |
| numberError | ಸೊನ್ನೆ ಅಥವಾ ಧನಾತ್ಮಕ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ. | 0 ಅಥವಾ ಧನಾತ್ಮಕ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ. | Simpler. |
| steps | ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಹಂತಗಳು | ಅರ್ಜಿ ಹೇಗೆ ಸಲ್ಲಿಸಬೇಕು | Plainer. |
| lastVerified | ಕೊನೆಯ ಪರಿಶೀಲನೆ {date} | ಕೊನೆಯದಾಗಿ ಪರಿಶೀಲಿಸಿದ್ದು {date} | Plainer. |
| videos | ವಿವರಣಾತ್ಮಕ ವೀಡಿಯೊಗಳು | ವಿವರಣೆ ವೀಡಿಯೊಗಳು | Simpler. |
| subsidy | ಸಹಾಯಧನ | ಸಬ್ಸಿಡಿ (ಸಹಾಯಧನ) | Both are used; keeping the familiar word helps. |

### `lib/filingText.ts` — Hindi

`output`, `compositionTurnoverPaise` and `disclaimer` were fixed in code (see the top table).

| key | now | suggestion | why |
|---|---|---|---|
| pending | जाँच जारी है, पोर्टल से मिलाएँ | जाँच चल रही है, पोर्टल से मिलाएँ | "जारी" is formal. |
| note | रुपये बिना कॉमा लिखें। पता न हो तो खाली छोड़ें। शून्य हो तो 0 लिखें। | रुपये बिना कॉमा के लिखें। पता न हो तो खाली छोड़ें। शून्य हो तो 0 लिखें। | Grammar. |
| invalid | शून्य या उससे बड़ी रकम लिखें, दशमलव के बाद दो अंक तक। दर 100% तक रखें। | 0 या उससे बड़ी रकम लिखें, दशमलव के बाद दो अंक तक। दर 100% तक रखें। | Simpler. |
| gst | जीएसटी | GST | Common speech. |

### `lib/filingText.ts` — Kannada

`output` and `compositionTurnoverPaise` were fixed in code (see the top table).

| key | now | suggestion | why |
|---|---|---|---|
| official | ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗ | ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗ | What people say. |
| invalid | ಶೂನ್ಯ ಅಥವಾ ಹೆಚ್ಚಿನ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ, ದಶಮಾಂಶದ ನಂತರ ಎರಡು ಅಂಕಿವರೆಗೆ. ದರ 100% ಮೀರಬಾರದು. | 0 ಅಥವಾ ಹೆಚ್ಚಿನ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ, ದಶಮಾಂಶದ ನಂತರ ಎರಡು ಅಂಕಿವರೆಗೆ. ದರ 100% ಮೀರಬಾರದು. | Simpler. |
| otherIncomePaise | ಬ್ಯಾಂಕ್ ಬಡ್ಡಿ ಹೊರತಾದ ಇತರ ಆದಾಯ | ಬ್ಯಾಂಕ್ ಬಡ್ಡಿ ಬಿಟ್ಟು ಬೇರೆ ಆದಾಯ | Simpler. |
| gst | ಜಿಎಸ್‌ಟಿ | GST | Common speech. |
| disclaimer | Kosh AI ಯಾವುದೇ ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಮಾಡುವುದಿಲ್ಲ, ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. ಪ್ರತಿ ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ ನೀವೇ ಸಲ್ಲಿಸಿ. ಬಂಡವಾಳ ಲಾಭ, ವಿದೇಶಿ ಆಸ್ತಿ, ಆಡಿಟ್ ಅಥವಾ ಇಲ್ಲಿ ಇಲ್ಲದ ವಿಷಯಗಳಿಗೆ CA ಸಲಹೆ ಪಡೆಯಿರಿ. | Kosh AI ಯಾವುದೇ ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಮಾಡುವುದಿಲ್ಲ, ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. ಪ್ರತಿ ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ ನೀವೇ ಸಲ್ಲಿಸಿ. ಬಂಡವಾಳ ಲಾಭ (ಕ್ಯಾಪಿಟಲ್ ಗೇನ್ಸ್), ವಿದೇಶಿ ಆಸ್ತಿ, ಆಡಿಟ್ ಅಥವಾ ಇಲ್ಲಿ ಇಲ್ಲದ ವಿಷಯಗಳಿಗೆ CA ಸಲಹೆ ಪಡೆಯಿರಿ. | Clarify the tax term. |

## Checked with no change

All remaining keys in the three files were read against the English and are either literal or already use common words. The keys not listed above as fixed or suggested are:

- `lib/loanText.ts`: `inputs`, `score`, `ready`, `almost`, `notYet`, `fixes`, `noFixes`, `points`, `yearsInBusiness`, `annualTurnoverPaise`, `invalidTurnover`, `gstRegistered`, `udyamRegistered`, `gstOnTimeMonths`, `digitalReceiptPct`, `overdueMsmeBills`, `itrFiledYears`, `yes`, `no`, `none`, `on_time`, `late`, `books`, `trackRecord`, `repayment`, `fix_gst`; plus the checked row in the other language for `title` (kn), `bankStatementMonths` (hi), `incomeTax` (kn), `gst` (hi), `bankVisibility` (hi), `cashStability` (hi), `fix_bankVisibility` (hi) and `fix_incomeTax` (hi).
- `lib/schemesText.ts`: `heading`, `video`, `missing`, `registration`, `profile`, `pickClient`, `enterManually`, `fromClientRecord`, `results`, `notSure`, `yes`, `no`, `state`, `annualTurnover`, `employees`, `yearsInBusiness`, `udyamRegistered`, `ownerWoman`, `ownerAge`, `partnership`, `pvt_ltd`, `opc`, `services`, `trading`, `artisan`, `street_vending`, `regular`, `turnoverError`, `whatToCheck`, `whyUnlikely`, `en`, `hi`, `kn`, `tax`, and the 36 state names; plus the checked row in the other language for `loan` (kn), `training` (kn), `videos` (hi) and `subsidy` (hi).
- `lib/filingText.ts`: `title`, `portal`, `incometax`, `guide`, `ready`, `numbers`, `scheme`, `both`, `turnoverDigitalPaise`, `turnoverCashPaise`, `professionReceiptsPaise`, `bankInterestPaise`, `taxableOutwardPaise`, `itc`, `compositionRatePercent`, `quarter`, `year`, `steps`, `avoid`, `copy`, `copied`, `manual`, `videos`; plus the checked row in the other language for `pending` (kn), `note` (kn), `official` (hi), `otherIncomePaise` (hi) and `gst` (hi).

## Other text in the issue scope

- The ITR-4 Form 10-IEA prerequisite in `lib/filing/guides.ts` (already on `main`) reads correctly in Hindi (`नई कर व्यवस्था अपने आप लागू है। ...`) and Kannada (`ಹೊಸ ತೆರಿಗೆ ಪದ್ಧತಿ ತಾನಾಗಿಯೇ ಅನ್ವಯಿಸುತ್ತದೆ. ...`) and matches the English; a native reviewer should still confirm the form name and date wording.
- The client-picker strings (`pickClient`, `enterManually`, `fromClientRecord`, `clientHint`) are included in the `schemesText.ts` tables above; `clientHint` is the only one with a suggested change.
