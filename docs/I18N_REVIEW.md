# Hindi and Kannada native-speaker review

Review your native language as a speaker familiar with the way Indian shopkeepers talk about bills, books and tax.

- Check whether GST, ITC (input tax credit), invoice, ledger and tax deadline are accurate and used consistently.
- Use a polite, natural register that a shopkeeper can understand. Check spelling, punctuation and the correct script. Product names and familiar acronyms may stay in Latin script.
- Compare with English for changes in meaning, missing instructions and who is responsible for each action. Keep placeholders such as `{n}` and `{d}` intact. Dotted numbers in keys are zero-based list positions.

Edit the last two columns and send back the edited file. Mark **OK** or **change** for the language you reviewed, for example **Hindi: OK**. For a change, put the full replacement in **Suggested wording** and label it Hindi or Kannada. If you review both languages, record a verdict for each.

## Mechanical issues found

None. All entries passed the non-empty text, placeholder and script checks.

## `ownerText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| title | Your GST status | आपका GST हाल | ನಿಮ್ಮ GST ಸ್ಥಿತಿ | | |
| due | Your GST return is due in {n} days ({d}). | आपका GST रिटर्न {n} दिन में भरना है ({d})। | ನಿಮ್ಮ GST ರಿಟರ್ನ್ ಅನ್ನು {n} ದಿನಗಳಲ್ಲಿ ಸಲ್ಲಿಸಬೇಕು ({d}). | | |
| ok | All good. There is nothing you need to do. | सब ठीक है। आपकी ओर से कुछ करना बाकी नहीं। | ಎಲ್ಲವೂ ಸರಿಯಾಗಿದೆ. ನೀವು ಏನೂ ಮಾಡಬೇಕಿಲ್ಲ. | | |
| missing | {n} supplier bills are not in the government record. We have reminded the suppliers. Until they file, you may lose input credit. | {n} सप्लायर के बिल सरकारी रिकॉर्ड में नहीं दिख रहे। हमने सप्लायर को याद दिलाया है। जब तक वे रिटर्न नहीं भरते, आपका इनपुट क्रेडिट रुक सकता है। | {n} ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳು ಸರ್ಕಾರದ ದಾಖಲೆಯಲ್ಲಿ ಕಾಣಿಸುತ್ತಿಲ್ಲ. ನಾವು ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸಿದ್ದೇವೆ. ಅವರು ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವವರೆಗೆ ನಿಮ್ಮ ಇನ್‌ಪುಟ್ ಕ್ರೆಡಿಟ್ ತಡೆಯಾಗಬಹುದು. | | |
| mismatch | {n} bills have a different amount or number. Your CA will check them. | {n} बिलों में रकम या नंबर मेल नहीं खा रहा। आपका CA इन्हें जाँचेगा। | {n} ಬಿಲ್‌ಗಳಲ್ಲಿ ಮೊತ್ತ ಅಥವಾ ಸಂಖ್ಯೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ನಿಮ್ಮ CA ಅವುಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ. | | |
| cash | Only {p}% of the tax can be paid from your cash ledger. Add money before the last date. | टैक्स का सिर्फ़ {p}% नकद खाते से चुकाया जा सकता है। आख़िरी तारीख़ से पहले खाते में पैसे जमा करें। | ತೆರಿಗೆಯ {p}% ಮಾತ್ರ ನಗದು ಖಾತೆಯಿಂದ ಪಾವತಿಸಲು ಸಾಧ್ಯ. ಕೊನೆಯ ದಿನಾಂಕದ ಮೊದಲು ಖಾತೆಗೆ ಹಣ ಹಾಕಿ. | | |
| pay | Tax to pay this month: {a} | इस महीने भरने वाला टैक्स: {a} | ಈ ತಿಂಗಳು ಪಾವತಿಸಬೇಕಾದ ತೆರಿಗೆ: {a} | | |
| safe | Kosh AI never files a return. You or your CA file it with your own OTP. | Kosh AI कभी रिटर्न नहीं भरता। रिटर्न आप या आपके CA अपने OTP से भरते हैं। | Kosh AI ಎಂದಿಗೂ ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. ನೀವು ಅಥವಾ ನಿಮ್ಮ CA ನಿಮ್ಮ OTP ಯಿಂದ ಸಲ್ಲಿಸುತ್ತೀರಿ. | | |
| LANGS.label | English | हिंदी | ಕನ್ನಡ | | |
| LISTEN.0 | ▶ Listen | ▶ सुनें | ▶ ಕೇಳಿ | | |
| LISTEN.1 | ■ Stop | ■ रोकें | ■ ನಿಲ್ಲಿಸಿ | | |

## `landingText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| skip | Skip to content | मुख्य सामग्री पर जाएँ | ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ | | |
| navLabel | Main | मुख्य नेविगेशन | ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್ | | |
| homeLabel | Kosh AI home | Kosh AI मुख्य पृष्ठ | Kosh AI ಮುಖಪುಟ | | |
| languageLabel | Language | भाषा | ಭಾಷೆ | | |
| filmLabel | Bills on a shop counter settle into a ledger, ending with a human stamp. | दुकान के काउंटर के बिल खाते में जुड़ते हैं और अंत में इंसान मोहर लगाता है। | ಅಂಗಡಿಯ ಕೌಂಟರ್‌ನ ಬಿಲ್‌ಗಳು ಲೆಕ್ಕದ ಪುಸ್ತಕಕ್ಕೆ ಸೇರುತ್ತವೆ, ಕೊನೆಯಲ್ಲಿ ಮನುಷ್ಯರು ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ. | | |
| posterLabel | A ledger with bills settled into rows and one vermilion stamp | खाते की पंक्तियों में सजे बिल और एक सिंदूरी मोहर | ಸಾಲುಗಳಲ್ಲಿ ಜೋಡಿಸಿದ ಬಿಲ್‌ಗಳು ಮತ್ತು ಒಂದು ಕೆಂಪು ಮುದ್ರೆ ಇರುವ ಲೆಕ್ಕದ ಪುಸ್ತಕ | | |
| navFlow | How it works | कैसे काम करता है | ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ | | |
| navProduct | Product | प्रोडक्ट | ಉತ್ಪನ್ನ | | |
| navProof | Proof | प्रमाण | ಪುರಾವೆ | | |
| signIn | Sign in | साइन इन | ಸೈನ್ ಇನ್ | | |
| demo | Try the live demo | लाइव डेमो देखें | ಲೈವ್ ಡೆಮೊ ನೋಡಿ | | |
| kicker | KOSH AI  ·  GST, TDS AND E-WAY BILLS FOR SMALL BUSINESS | KOSH AI  ·  छोटे व्यापार के लिए GST, TDS और ई-वे बिल | KOSH AI  ·  ಸಣ್ಣ ವ್ಯಾಪಾರಕ್ಕಾಗಿ GST, TDS ಮತ್ತು ಇ-ವೇ ಬಿಲ್ | | |
| h1a | The work arrives done. | काम पूरा होकर आता है। | ಕೆಲಸ ಮುಗಿದು ಬರುತ್ತದೆ. | | |
| h1b | A human files. | फाइल इंसान करता है। | ಸಲ್ಲಿಸುವುದು ಮನುಷ್ಯ. | | |
| lede | Kosh AI reads the bills, does the arithmetic, chases the suppliers and explains it all in the owner's language. Then it stops, and a person stamps it. | Kosh AI बिल पढ़ता है, हिसाब करता है, सप्लायर को याद दिलाता है और सब कुछ मालिक की भाषा में समझाता है। फिर रुक जाता है, और एक इंसान मोहर लगाता है। | Kosh AI ಬಿಲ್‌ಗಳನ್ನು ಓದುತ್ತದೆ, ಲೆಕ್ಕ ಮಾಡುತ್ತದೆ, ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುತ್ತದೆ ಮತ್ತು ಎಲ್ಲವನ್ನೂ ಮಾಲೀಕರ ಭಾಷೆಯಲ್ಲಿ ವಿವರಿಸುತ್ತದೆ. ನಂತರ ನಿಲ್ಲುತ್ತದೆ, ಮತ್ತು ಒಬ್ಬ ವ್ಯಕ್ತಿ ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ. | | |
| loading | Loading the film | फिल्म लोड हो रही है | ಫಿಲ್ಮ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ | | |
| scroll | Scroll | नीचे जाएँ | ಕೆಳಗೆ ಹೋಗಿ | | |
| beats.0 | Bills pile up in a bag, a chat, a shoebox. | बिल थैले, चैट और जूतों के डिब्बे में जमा होते रहते हैं। | ಬಿಲ್‌ಗಳು ಚೀಲ, ಚಾಟ್ ಮತ್ತು ಶೂ ಡಬ್ಬದಲ್ಲಿ ಕೂಡುತ್ತಲೇ ಇರುತ್ತವೆ. | | |
| beats.1 | Kosh AI threads each one to the ledger and checks the arithmetic. | Kosh AI हर बिल को खाते से जोड़ता है और हिसाब जाँचता है। | Kosh AI ಪ್ರತಿ ಬಿಲ್ ಅನ್ನು ಖಾತೆಗೆ ಜೋಡಿಸಿ ಲೆಕ್ಕ ಪರಿಶೀಲಿಸುತ್ತದೆ. | | |
| beats.2 | One person reads it, and stamps it. Nothing files itself. | एक व्यक्ति पढ़ता है और मोहर लगाता है। कुछ भी अपने आप फाइल नहीं होता। | ಒಬ್ಬ ವ್ಯಕ್ತಿ ಓದಿ ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ. ಯಾವುದೂ ತಾನಾಗಿ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ. | | |
| statement | A shop owner should never need to understand GSTR-2B, Rule 37 or Section 194C to stay compliant. | दुकानदार को GSTR-2B, नियम 37 या धारा 194C समझे बिना भी नियमों का पालन कर पाना चाहिए। | ಅಂಗಡಿ ಮಾಲೀಕರು GSTR-2B, ನಿಯಮ 37 ಅಥವಾ ಸೆಕ್ಷನ್ 194C ಅರ್ಥಮಾಡಿಕೊಳ್ಳದೆಯೂ ನಿಯಮ ಪಾಲಿಸುವಂತಿರಬೇಕು. | | |
| riseKicker | THE ACCOUNTANT'S VIEW | अकाउंटेंट का नज़ारा | ಲೆಕ್ಕಿಗರ ನೋಟ | | |
| riseTitle | Eighty clients. One queue. | अस्सी ग्राहक। एक कतार। | ಎಂಬತ್ತು ಗ್ರಾಹಕರು. ಒಂದು ಸಾಲು. | | |
| riseBody | The CA sees every client ranked by deadline and exceptions, and opens only what needs a human. | CA हर ग्राहक को आख़िरी तारीख़ और गड़बड़ियों के क्रम में देखता है और सिर्फ़ वही खोलता है जहाँ इंसान चाहिए। | CA ಪ್ರತಿ ಗ್ರಾಹಕರನ್ನು ಕೊನೆಯ ದಿನಾಂಕ ಮತ್ತು ದೋಷಗಳ ಕ್ರಮದಲ್ಲಿ ನೋಡುತ್ತಾರೆ, ಮನುಷ್ಯ ಬೇಕಾದದ್ದನ್ನು ಮಾತ್ರ ತೆರೆಯುತ್ತಾರೆ. | | |
| sandbox | Sandbox data. This console cannot file returns. | सैंडबॉक्स डेटा। यह कंसोल रिटर्न फाइल नहीं कर सकता। | ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಡೇಟಾ. ಈ ಕನ್ಸೋಲ್ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. | | |
| kpi.0 | Clients | ग्राहक | ಗ್ರಾಹಕರು | | |
| kpi.1 | Ready to file | फाइल के लिए तैयार | ಸಲ್ಲಿಕೆಗೆ ಸಿದ್ಧ | | |
| kpi.2 | With exceptions | गड़बड़ी वाले | ದೋಷಗಳಿರುವವು | | |
| kpi.3 | Total exceptions | कुल गड़बड़ियाँ | ಒಟ್ಟು ದೋಷಗಳು | | |
| due | Due | अंतिम तिथि | ಕೊನೆಯ ದಿನಾಂಕ | | |
| agentsKicker | FROM BILL TO APPROVAL | बिल से मंज़ूरी तक | ಬಿಲ್‌ನಿಂದ ಅನುಮೋದನೆಯವರೆಗೆ | | |
| agentsTitle | What the agents do | एजेंट क्या करते हैं | ಏಜೆಂಟ್‌ಗಳು ಏನು ಮಾಡುತ್ತವೆ | | |
| agents.0.title | Read the bill | बिल पढ़ना | ಬಿಲ್ ಓದುವುದು | | |
| agents.0.body | Extract bill details from a photo or PDF, validate the GSTIN and flag uncertain readings for review. | फोटो या PDF से बिल की जानकारी निकालते हैं, GSTIN जाँचते हैं और अस्पष्ट जानकारी समीक्षा के लिए चिह्नित करते हैं। | ಫೋಟೋ ಅಥವಾ PDF ನಿಂದ ಬಿಲ್ ವಿವರಗಳನ್ನು ಪಡೆಯುತ್ತವೆ, GSTIN ಪರಿಶೀಲಿಸುತ್ತವೆ ಮತ್ತು ಸ್ಪಷ್ಟವಿಲ್ಲದ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲನೆಗೆ ಗುರುತಿಸುತ್ತವೆ. | | |
| agents.1.title | Check the arithmetic | हिसाब जाँचना | ಲೆಕ್ಕ ಪರಿಶೀಲಿಸುವುದು | | |
| agents.1.body | A deterministic engine calculates GST, TDS and e-way-bill validity. The language model never does the sums. | निश्चित नियमों वाला इंजन GST, TDS और ई-वे बिल की वैधता की गणना करता है। भाषा मॉडल हिसाब नहीं करता। | ನಿಶ್ಚಿತ ನಿಯಮಗಳ ಎಂಜಿನ್ GST, TDS ಮತ್ತು ಇ-ವೇ ಬಿಲ್ ಮಾನ್ಯತೆಯನ್ನು ಲೆಕ್ಕ ಮಾಡುತ್ತದೆ. ಭಾಷಾ ಮಾದರಿ ಲೆಕ್ಕ ಮಾಡುವುದಿಲ್ಲ. | | |
| agents.2.title | Nudge the supplier | सप्लायर को याद दिलाना | ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುವುದು | | |
| agents.2.body | Match bills with GSTR-2B and follow up on missing entries. At most three nudges per invoice, at least 48 hours apart. | बिलों का GSTR-2B से मिलान करके छूटी प्रविष्टियों के लिए याद दिलाते हैं। प्रति बिल अधिकतम तीन रिमाइंडर, कम से कम 48 घंटे के अंतर से। | ಬಿಲ್‌ಗಳನ್ನು GSTR-2B ಜೊತೆ ಹೊಂದಿಸಿ, ಕಾಣೆಯಾದ ದಾಖಲೆಗಳಿಗೆ ನೆನಪಿಸುತ್ತವೆ. ಪ್ರತಿ ಬಿಲ್‌ಗೆ ಗರಿಷ್ಠ ಮೂರು ನೆನಪೋಲೆಗಳು, ಕನಿಷ್ಠ 48 ಗಂಟೆಗಳ ಅಂತರದಲ್ಲಿ. | | |
| agents.3.title | Explain in the owner's language | मालिक की भाषा में समझाना | ಮಾಲೀಕರ ಭಾಷೆಯಲ್ಲಿ ವಿವರಿಸುವುದು | | |
| agents.3.body | Give the owner a grounded summary in English, Hindi or Kannada, using only numbers the engine produced. | इंजन के दिए आँकड़ों से ही अंग्रेज़ी, हिंदी या कन्नड़ में मालिक को सारांश समझाते हैं। | ಎಂಜಿನ್ ನೀಡಿದ ಅಂಕಿಗಳನ್ನೇ ಬಳಸಿ ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಮಾಲೀಕರಿಗೆ ಸಾರಾಂಶ ನೀಡುತ್ತವೆ. | | |
| agents.4.title | Stop for a human | इंसान की मंज़ूरी के लिए रुकना | ಮನುಷ್ಯರ ಅನುಮತಿಗಾಗಿ ನಿಲ್ಲುವುದು | | |
| agents.4.body | Prepare the draft for review. Filing needs a person's approval and a single-use OTP bound to that exact draft. | ड्राफ्ट समीक्षा के लिए तैयार करते हैं। फाइल करने के लिए इंसान की मंज़ूरी और उसी ड्राफ्ट से जुड़ा एक बार का OTP चाहिए। | ಪರಿಶೀಲನೆಗಾಗಿ ಕರಡು ಸಿದ್ಧಪಡಿಸುತ್ತವೆ. ಸಲ್ಲಿಸಲು ಮನುಷ್ಯರ ಅನುಮತಿ ಮತ್ತು ಅದೇ ಕರಡಿಗೆ ಸಂಬಂಧಿಸಿದ ಒಮ್ಮೆ ಬಳಸುವ OTP ಬೇಕು. | | |
| flowKicker | HOW IT WORKS | कैसे काम करता है | ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ | | |
| flowTitle | Eight steps. You touch two. | आठ कदम। आप सिर्फ़ दो करते हैं। | ಎಂಟು ಹಂತಗಳು. ನೀವು ಎರಡನ್ನು ಮಾಡುತ್ತೀರಿ. | | |
| steps.0 | Bills arrive | बिल आते हैं | ಬಿಲ್‌ಗಳು ಬರುತ್ತವೆ | | |
| steps.1 | Read the bill | बिल पढ़ना | ಬಿಲ್ ಓದುವುದು | | |
| steps.2 | Match with GSTR‑2B | GSTR-2B से मिलान | GSTR-2B ಜೊತೆ ಹೊಂದಾಣಿಕೆ | | |
| steps.3 | Chase the supplier | सप्लायर को याद दिलाना | ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುವುದು | | |
| steps.4 | Check the rest | बाकी जाँच | ಉಳಿದ ಪರಿಶೀಲನೆ | | |
| steps.5 | Explain simply | सरल भाषा में समझाना | ಸರಳವಾಗಿ ವಿವರಿಸುವುದು | | |
| steps.6 | Human approves | इंसान मंज़ूर करता है | ಮನುಷ್ಯ ಒಪ್ಪುತ್ತಾರೆ | | |
| steps.7 | Save, never file | सहेजें, फाइल नहीं | ಉಳಿಸಿ, ಸಲ್ಲಿಸಬೇಡಿ | | |
| proofKicker | PROOF, NOT PROMISES | वादे नहीं, प्रमाण | ಭರವಸೆಯಲ್ಲ, ಪುರಾವೆ | | |
| proofTitle | What we can actually show | जो हम सच में दिखा सकते हैं | ನಾವು ನಿಜವಾಗಿ ತೋರಿಸಬಹುದಾದದ್ದು | | |
| proof.0 | automated tests passing | ऑटोमैटिक टेस्ट पास | ಸ್ವಯಂಚಾಲಿತ ಪರೀಕ್ಷೆಗಳು ಪಾಸ್ | | |
| proof.1 | languages on the owner view | ओनर व्यू की भाषाएँ | ಓನರ್ ವ್ಯೂ ಭಾಷೆಗಳು | | |
| proof.2 | kB first load on the owner view | kB पहला लोड, ओनर व्यू | kB ಮೊದಲ ಲೋಡ್, ಓನರ್ ವ್ಯೂ | | |
| proof.3 | supplier nudges per invoice, at most | प्रति बिल अधिकतम सप्लायर रिमाइंडर | ಪ್ರತಿ ಬಿಲ್‌ಗೆ ಗರಿಷ್ಠ ಪೂರೈಕೆದಾರ ನೆನಪೋಲೆಗಳು | | |
| proofNote | Tests: 924 Python and 50 workbench, run on 12 Nov 2026. Size: Next.js build output for /owner. Nudge cap: enforced in the tool and the engine. Not pilot results. | टेस्ट: 924 Python और 50 वर्कबेंच, 12 नवंबर 2026 को चलाए गए। आकार: /owner का Next.js बिल्ड आउटपुट। रिमाइंडर सीमा: टूल और इंजन दोनों में लागू। यह पायलट के नतीजे नहीं हैं। | ಪರೀಕ್ಷೆಗಳು: 924 Python ಮತ್ತು 50 ವರ್ಕ್‌ಬೆಂಚ್, 12 ನವೆಂಬರ್ 2026 ರಂದು ಚಲಾಯಿಸಲಾಗಿದೆ. ಗಾತ್ರ: /owner ನ Next.js ಬಿಲ್ಡ್ ಔಟ್‌ಪುಟ್. ಮಿತಿ: ಟೂಲ್ ಮತ್ತು ಎಂಜಿನ್ ಎರಡರಲ್ಲೂ ಜಾರಿಯಲ್ಲಿದೆ. ಇವು ಪೈಲಟ್ ಫಲಿತಾಂಶಗಳಲ್ಲ. | | |
| closeTitle | Compliance that arrives done. | काम पूरा होकर आता है। | ಕೆಲಸ ಮುಗಿದು ಬರುತ್ತದೆ. | | |
| closeBody | Open the live demo with one click. No account needed. | एक क्लिक में लाइव डेमो खोलें। खाता नहीं चाहिए। | ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಲೈವ್ ಡೆಮೊ ತೆರೆಯಿರಿ. ಖಾತೆ ಬೇಕಿಲ್ಲ. | | |
| code | Read the code | कोड पढ़ें | ಕೋಡ್ ಓದಿ | | |
| foot | Sandbox build. Nothing is filed or sent automatically. Not tax or legal advice. | सैंडबॉक्स बिल्ड। कुछ भी अपने आप फाइल या भेजा नहीं जाता। यह कर या कानूनी सलाह नहीं है। | ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಬಿಲ್ಡ್. ಯಾವುದೂ ತಾನಾಗಿ ಸಲ್ಲಿಕೆ ಅಥವಾ ರವಾನೆಯಾಗುವುದಿಲ್ಲ. ಇದು ತೆರಿಗೆ ಅಥವಾ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ. | | |
| LAND\_LANGS.label | EN | हिं | ಕನ್ನಡ | | |

## `authText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| brand | Kosh AI | Kosh AI | Kosh AI | | |
| language | Language | भाषा | ಭಾಷೆ | | |
| languageName | EN | हिं | ಕನ್ನಡ | | |
| home | Back to home | होम पर वापस | ಮುಖಪುಟಕ್ಕೆ ಮರಳಿ | | |
| skip | Skip to content | मुख्य भाग पर जाएँ | ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ | | |
| eyebrow | KOSH AI · EVALUATION BUILD | KOSH AI · मूल्यांकन संस्करण | KOSH AI · ಮೌಲ್ಯಮಾಪನ ಆವೃತ್ತಿ | | |
| signIn | Sign in | साइन इन | ಸೈನ್ ಇನ್ | | |
| signInTitle | Welcome back. | फिर से स्वागत है। | ಮತ್ತೆ ಸ್ವಾಗತ. | | |
| signInBody | Your bills, books and next steps, in one workbench. | बिल, बही और अगले कदम, एक ही जगह। | ಬಿಲ್, ಲೆಕ್ಕ ಮತ್ತು ಮುಂದಿನ ಕೆಲಸ, ಒಂದೇ ಕಡೆ. | | |
| username | Username | यूज़रनेम | ಬಳಕೆದಾರ ಹೆಸರು | | |
| password | Password | पासवर्ड | ಪಾಸ್‌ವರ್ಡ್ | | |
| showPassword | Show password | पासवर्ड दिखाएँ | ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ | | |
| signingIn | Signing you in… | साइन इन हो रहा है… | ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ… | | |
| signInFailed | Could not sign in. Please try again. | साइन इन नहीं हुआ। फिर कोशिश करें। | ಸೈನ್ ಇನ್ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| demoButton | Demo admin: sign in with one click | डेमो एडमिन: एक क्लिक में साइन इन | ಡೆಮೊ ಅಡ್ಮಿನ್: ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಸೈನ್ ಇನ್ | | |
| demoHint | Evaluating Kosh AI? This fills in the demo administrator’s details and signs you in. No account is needed. | Kosh AI देख रहे हैं? डेमो की जानकारी भरकर साइन इन होगा। खाते की ज़रूरत नहीं है। | Kosh AI ನೋಡುತ್ತಿದ್ದೀರಾ? ಡೆಮೊ ವಿವರಗಳನ್ನು ತುಂಬಿ ಸೈನ್ ಇನ್ ಮಾಡುತ್ತದೆ. ಖಾತೆ ಬೇಕಿಲ್ಲ. | | |
| demoChecking | Demo admin: checking the server… | डेमो: सर्वर जाँच रहे हैं… | ಡೆಮೊ: ಸರ್ವರ್ ಪರಿಶೀಲನೆ… | | |
| demoUnavailable | Could not reach the server to set up the demo sign-in. | डेमो के लिए सर्वर से संपर्क नहीं हुआ। | ಡೆಮೊಗಾಗಿ ಸರ್ವರ್ ಸಂಪರ್ಕ ಸಿಗಲಿಲ್ಲ. | | |
| retry | Try again | फिर कोशिश करें | ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ | | |
| demoOff | The one-click demo is switched off on this server. Use your username and password. | इस सर्वर पर डेमो बंद है। यूज़रनेम और पासवर्ड डालें। | ಈ ಸರ್ವರ್‌ನಲ್ಲಿ ಡೆಮೊ ಇಲ್ಲ. ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ. | | |
| demoStarting | Demo details filled in. Signing you in… | डेमो जानकारी भरी गई। साइन इन हो रहा है… | ಡೆಮೊ ವಿವರ ತುಂಬಿದೆ. ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ… | | |
| or | or use your username and password | या यूज़रनेम और पासवर्ड डालें | ಅಥವಾ ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ | | |
| newHere | New here? | पहली बार आए हैं? | ಹೊಸದಾಗಿ ಬಂದಿದ್ದೀರಾ? | | |
| requestAccess | Request access | प्रवेश का अनुरोध करें | ಪ್ರವೇಶ ಕೇಳಿ | | |
| assurance | Nothing is filed or sent automatically. | कुछ भी अपने आप दाखिल या भेजा नहीं जाता। | ಯಾವುದೂ ತಾನಾಗಿ ಸಲ್ಲಿಕೆ ಅಥವಾ ರವಾನೆ ಆಗುವುದಿಲ್ಲ. | | |
| signupEyebrow | A LITTLE LESS PAPERWORK | कागज़ी काम थोड़ा कम | ಕಾಗದದ ಕೆಲಸ ಸ್ವಲ್ಪ ಕಡಿಮೆ | | |
| signupTitle | Join the team. | टीम से जुड़ें। | ತಂಡಕ್ಕೆ ಸೇರಿ. | | |
| signupBody | Bring your practice or business to Kosh AI. Tell us a little about your work and ask the team for access. | अपने काम में Kosh AI जोड़ें। अपने बारे में बताएँ और टीम से प्रवेश माँगें। | ನಿಮ್ಮ ಕೆಲಸಕ್ಕೆ Kosh AI ಸೇರಿಸಿ. ನಿಮ್ಮ ಬಗ್ಗೆ ತಿಳಿಸಿ, ತಂಡದಿಂದ ಪ್ರವೇಶ ಕೇಳಿ. | | |
| benefitBills | Start with the bills | बिल से शुरुआत | ಬಿಲ್‌ನಿಂದ ಆರಂಭಿಸಿ | | |
| benefitBillsBody | Read bills and bring the figures into your books. | बिल पढ़ें और आँकड़े बही में लाएँ। | ಬಿಲ್ ಓದಿ, ಅಂಕಿಗಳನ್ನು ಲೆಕ್ಕಕ್ಕೆ ಸೇರಿಸಿ. | | |
| benefitChecks | See the working | हिसाब देखें | ಲೆಕ್ಕವನ್ನು ನೋಡಿ | | |
| benefitChecksBody | Check the GST, TDS and e-way bill arithmetic. | GST, TDS और ई-वे बिल का हिसाब जाँचें। | GST, TDS ಮತ್ತು ಇ-ವೇ ಬಿಲ್ ಲೆಕ್ಕ ಪರಿಶೀಲಿಸಿ. | | |
| benefitHuman | Keep the final say | अंतिम फैसला आपका | ಅಂತಿಮ ನಿರ್ಧಾರ ನಿಮ್ಮದು | | |
| benefitHumanBody | Review the draft. A person approves and files. | मसौदा जाँचें। मंज़ूरी और दाखिला इंसान करता है। | ಕರಡು ಪರಿಶೀಲಿಸಿ. ವ್ಯಕ್ತಿಯೇ ಅನುಮೋದಿಸಿ ಸಲ್ಲಿಸುತ್ತಾರೆ. | | |
| signupFormBody | Access is arranged by the team. This form opens an email draft. | टीम प्रवेश देती है। यह फ़ॉर्म ईमेल का मसौदा खोलता है। | ತಂಡವು ಪ್ರವೇಶ ನೀಡುತ್ತದೆ. ಈ ಫಾರ್ಮ್ ಇಮೇಲ್ ಕರಡು ತೆರೆಯುತ್ತದೆ. | | |
| name | Your name | आपका नाम | ನಿಮ್ಮ ಹೆಸರು | | |
| email | Work email | काम का ईमेल | ಕೆಲಸದ ಇಮೇಲ್ | | |
| firm | Firm or business name | फ़र्म या व्यवसाय का नाम | ಸಂಸ್ಥೆ ಅಥವಾ ವ್ಯಾಪಾರದ ಹೆಸರು | | |
| role | Your role | आपकी भूमिका | ನಿಮ್ಮ ಪಾತ್ರ | | |
| chooseRole | Choose your role | भूमिका चुनें | ಪಾತ್ರ ಆಯ್ಕೆ ಮಾಡಿ | | |
| roleCA | CA / accountant | सीए / लेखाकार | ಸಿಎ / ಲೆಕ್ಕಿಗ | | |
| roleOwner | Business owner | व्यवसाय मालिक | ವ್ಯಾಪಾರ ಮಾಲೀಕ | | |
| roleOther | Other | अन्य | ಇತರೆ | | |
| note | Anything we should know? (optional) | कुछ और बताना चाहेंगे? (वैकल्पिक) | ಇನ್ನೇನಾದರೂ ತಿಳಿಸುವಿರಾ? (ಐಚ್ಛಿಕ) | | |
| consent | I agree to be contacted about my access request. | प्रवेश अनुरोध के बारे में संपर्क करने की सहमति है। | ಪ್ರವೇಶ ವಿನಂತಿಯ ಬಗ್ಗೆ ಸಂಪರ್ಕಿಸಲು ನನ್ನ ಒಪ್ಪಿಗೆ ಇದೆ. | | |
| emailHint | Review and send the draft in your email app. Submitting this form does not create an account. | ईमेल ऐप में मसौदा जाँचकर भेजें। इस फ़ॉर्म से खाता नहीं बनता। | ಇಮೇಲ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಕರಡು ಪರಿಶೀಲಿಸಿ ಕಳುಹಿಸಿ. ಈ ಫಾರ್ಮ್ ಖಾತೆ ಸೃಷ್ಟಿಸುವುದಿಲ್ಲ. | | |
| openDraft | Request access by email | ईमेल से प्रवेश माँगें | ಇಮೇಲ್ ಮೂಲಕ ಪ್ರವೇಶ ಕೇಳಿ | | |
| unwired | Access requests are not wired up yet. No request has been sent. Please check back later. | प्रवेश अनुरोध अभी चालू नहीं हैं। कोई अनुरोध नहीं भेजा गया। बाद में फिर देखें। | ಪ್ರವೇಶ ವಿನಂತಿ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ಯಾವುದೇ ವಿನಂತಿ ಕಳುಹಿಸಿಲ್ಲ. ನಂತರ ಮತ್ತೆ ನೋಡಿ. | | |
| draftReady | An email draft was requested. If it did not open, check your email app. Review and send it yourself; nothing has been sent by Kosh AI. | ईमेल मसौदा खोलने का अनुरोध किया। न खुले तो ईमेल ऐप जाँचें। खुद जाँचकर भेजें; Kosh AI ने कुछ नहीं भेजा। | ಇಮೇಲ್ ಕರಡು ತೆರೆಯಲು ಕೇಳಲಾಗಿದೆ. ತೆರೆಯದಿದ್ದರೆ ಇಮೇಲ್ ಆ್ಯಪ್ ನೋಡಿ. ನೀವೇ ಪರಿಶೀಲಿಸಿ ಕಳುಹಿಸಿ; Kosh AI ಏನನ್ನೂ ಕಳುಹಿಸಿಲ್ಲ. | | |
| draftFailed | Could not open your email app. Please check that a mail app is set up and try again. | ईमेल ऐप नहीं खुला। ऐप की सेटिंग जाँचकर फिर कोशिश करें। | ಇಮೇಲ್ ಆ್ಯಪ್ ತೆರೆಯಲಿಲ್ಲ. ಆ್ಯಪ್ ಸಿದ್ಧವಿದೆಯೇ ನೋಡಿ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| required | Please complete this field. | यह जानकारी भरें। | ಈ ವಿವರ ತುಂಬಿ. | | |
| emailInvalid | Enter a valid work email address. | सही काम का ईमेल डालें। | ಸರಿಯಾದ ಕೆಲಸದ ಇಮೇಲ್ ನಮೂದಿಸಿ. | | |
| consentRequired | Please agree to be contacted before continuing. | आगे बढ़ने से पहले संपर्क की सहमति दें। | ಮುಂದುವರಿಯಲು ಸಂಪರ್ಕದ ಒಪ್ಪಿಗೆ ನೀಡಿ. | | |
| alreadyMember | Already have access? | प्रवेश पहले से है? | ಈಗಾಗಲೇ ಪ್ರವೇಶವಿದೆಯೇ? | | |
| emailSubject | Kosh AI access request | Kosh AI प्रवेश अनुरोध | Kosh AI ಪ್ರವೇಶ ವಿನಂತಿ | | |
| consentSummary | I agree to be contacted about this access request. | इस प्रवेश अनुरोध के बारे में संपर्क करने की सहमति है। | ಈ ಪ್ರವೇಶ ವಿನಂತಿಯ ಬಗ್ಗೆ ಸಂಪರ್ಕಿಸಲು ಒಪ್ಪಿಗೆ ಇದೆ. | | |

## `workbenchText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| clients | Clients | ग्राहक | ಗ್ರಾಹಕರು | | |
| books | Books | खाते | ಖಾತೆಗಳು | | |
| tally | Tally Assistant | Tally सहायक | Tally ಸಹಾಯಕ | | |
| owner | Owner view | मालिक का नज़रिया | ಮಾಲೀಕರ ನೋಟ | | |
| impact | Impact | असर | ಪರಿಣಾಮ | | |
| welcome | Welcome | परिचय | ಪರಿಚಯ | | |
| navigation | Main navigation | मुख्य नेविगेशन | ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್ | | |
| client | Client record | ग्राहक रिकॉर्ड | ಗ್ರಾಹಕರ ದಾಖಲೆ | | |
| commands | Commands | कमांड | ಆದೇಶಗಳು | | |
| commandTitle | Go to a workspace | कार्यस्थल खोलें | ಕಾರ್ಯಸ್ಥಳ ತೆರೆಯಿರಿ | | |
| commandSearch | Search pages or clients | पन्ने या ग्राहक खोजें | ಪುಟ ಅಥವಾ ಗ್ರಾಹಕರನ್ನು ಹುಡುಕಿ | | |
| commandHelp | Use ↑ and ↓ to choose, Enter to open, Esc to close. | ↑ और ↓ से चुनें, Enter से खोलें, Esc से बंद करें। | ↑ ಮತ್ತು ↓ ಬಳಸಿ ಆಯ್ಕೆ ಮಾಡಿ, Enter ಬಳಸಿ ತೆರೆಯಿರಿ, Esc ಬಳಸಿ ಮುಚ್ಚಿರಿ. | | |
| close | Close | बंद करें | ಮುಚ್ಚಿರಿ | | |
| noCommands | No matching pages | कोई पन्ना नहीं मिला | ಹೊಂದುವ ಪುಟಗಳಿಲ್ಲ | | |
| changeSearch | Clear search | खोज हटाएँ | ಹುಡುಕಾಟ ಅಳಿಸಿ | | |
| results | Matching pages | मिलते पन्ने | ಹೊಂದುವ ಪುಟಗಳು | | |
| darkTheme | Dark theme | गहरा रंग | ಗಾಢ ಬಣ್ಣ | | |
| lightTheme | Light theme | हल्का रंग | ತಿಳಿ ಬಣ್ಣ | | |
| theme | Colour theme | रंग थीम | ಬಣ್ಣದ ಥೀಮ್ | | |
| dataTable | View data table | आँकड़ों की तालिका देखें | ದತ್ತಾಂಶ ಕೋಷ್ಟಕ ನೋಡಿ | | |
| item | Item | मद | ವಿಷಯ | | |
| value | Value | मान | ಮೌಲ್ಯ | | |
| loading | Preparing your workspace | कार्यस्थल तैयार हो रहा है | ಕಾರ್ಯಸ್ಥಳ ಸಿದ್ಧವಾಗುತ್ತಿದೆ | | |
| error | This view could not be prepared. Your records have not changed. | यह नज़ारा तैयार नहीं हुआ। आपके रिकॉर्ड नहीं बदले हैं। | ಈ ನೋಟವನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ದಾಖಲೆಗಳು ಬದಲಾಗಿಲ್ಲ. | | |
| retry | Try again | फिर कोशिश करें | ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ | | |
| emptyClients | No client records yet | अभी कोई ग्राहक रिकॉर्ड नहीं है | ಇನ್ನೂ ಗ್ರಾಹಕರ ದಾಖಲೆಗಳಿಲ್ಲ | | |
| openBooks | Open Books | खाते खोलें | ಖಾತೆಗಳನ್ನು ತೆರೆಯಿರಿ | | |
| resetFilters | Clear filters | फ़िल्टर हटाएँ | ಫಿಲ್ಟರ್ ಅಳಿಸಿ | | |
| invoiceStatuses | Invoice reconciliation | बिलों का मिलान | ಬಿಲ್ ಹೊಂದಾಣಿಕೆ | | |
| invoiceCount | Invoices | बिल | ಬಿಲ್‌ಗಳು | | |
| priorities | Clients by priority score | प्राथमिकता अंकों के अनुसार ग्राहक | ಆದ್ಯತೆಯ ಅಂಕಗಳಂತೆ ಗ್ರಾಹಕರು | | |
| priorityPoints | Priority points | प्राथमिकता अंक | ಆದ್ಯತೆಯ ಅಂಕಗಳು | | |
| priorityNote | Score = exceptions × 10 + deadline proximity (up to 30 points). Counts follow the current filters. Sandbox records. | अंक = त्रुटियाँ × 10 + अंतिम तारीख़ की नज़दीकी (अधिकतम 30 अंक)। गिनती मौजूदा फ़िल्टर के अनुसार है। सैंडबॉक्स रिकॉर्ड। | ಅಂಕ = ದೋಷಗಳು × 10 + ಗಡುವಿನ ಸಮೀಪತೆ (ಗರಿಷ್ಠ 30 ಅಂಕ). ಎಣಿಕೆಗಳು ಆಯ್ದ ಫಿಲ್ಟರ್‌ಗಳಂತೆ ಬದಲಾಗುತ್ತವೆ. ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ದಾಖಲೆಗಳು. | | |
| hoursChart | Where the monthly hours go | महीने के घंटों का बँटवारा | ತಿಂಗಳ ಗಂಟೆಗಳ ಹಂಚಿಕೆ | | |
| monthlyHours | Hours per month | घंटे प्रति महीना | ತಿಂಗಳಿಗೆ ಗಂಟೆಗಳು | | |
| saved | Saved | बचत | ಉಳಿತಾಯ | | |
| remaining | Remaining | बाकी | ಉಳಿದದ್ದು | | |
| feesChart | Annual fees in the model | मॉडल में सालाना फ़ीस | ಮಾದರಿಯಲ್ಲಿ ವಾರ್ಷಿಕ ಶುಲ್ಕ | | |
| annualFees | Rupees per year | रुपये प्रति वर्ष | ವರ್ಷಕ್ಕೆ ರೂಪಾಯಿ | | |
| totalFees | Total fees | कुल फ़ीस | ಒಟ್ಟು ಶುಲ್ಕ | | |
| sortingFees | Sorting effort | छँटाई का काम | ವಿಂಗಡಣೆ ಕೆಲಸ | | |
| capacityChart | Capacity at different sorting shares | अलग छँटाई हिस्सों पर क्षमता | ವಿಂಗಡಣೆಯ ಪಾಲಿನಂತೆ ಸಾಮರ್ಥ್ಯ | | |
| shareDone | Sorting done (%) | छँटाई पूरी (%) | ವಿಂಗಡಣೆ ಪೂರ್ಣ (%) | | |
| capacity | Capacity (×) | क्षमता (×) | ಸಾಮರ್ಥ್ಯ (×) | | |
| modelNote | Calculated scenarios from your inputs, not measured results or a time series. | आपके इनपुट से गणना किए उदाहरण; मापे नतीजे या समय के आँकड़े नहीं। | ನಿಮ್ಮ ಇನ್‌ಪುಟ್‌ನಿಂದ ಲೆಕ್ಕ ಹಾಕಿದ ಉದಾಹರಣೆಗಳು; ಅಳೆಯಲಾದ ಫಲಿತಾಂಶ ಅಥವಾ ಕಾಲಮಾಲೆಯಲ್ಲ. | | |
| noSavings | At 0% sorting done, this model shows no saving. | 0% छँटाई पूरी होने पर मॉडल में कोई बचत नहीं है। | 0% ವಿಂಗಡಣೆ ಪೂರ್ಣವಾದಾಗ ಈ ಮಾದರಿಯಲ್ಲಿ ಉಳಿತಾಯವಿಲ್ಲ. | | |
| resetModel | Reset assumptions | अनुमान रीसेट करें | ಊಹೆಗಳನ್ನು ಮರುಹೊಂದಿಸಿ | | |
| ownerEyebrow | FOR THE SHOP OWNER | दुकान मालिक के लिए | ಅಂಗಡಿ ಮಾಲೀಕರಿಗಾಗಿ | | |
| language | Language | भाषा | ಭಾಷೆ | | |
| business | Demo business | डेमो व्यवसाय | ಡೆಮೋ ವ್ಯಾಪಾರ | | |
| emptyOwner | No business is available to explain yet. | अभी समझाने के लिए कोई व्यवसाय नहीं है। | ವಿವರಿಸಲು ಇನ್ನೂ ವ್ಯಾಪಾರ ಲಭ್ಯವಿಲ್ಲ. | | |
| speechError | Reading aloud stopped. Try again or read the card. | पढ़ना रुक गया। फिर कोशिश करें या कार्ड पढ़ें। | ಓದುವುದು ನಿಂತಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕಾರ್ಡ್ ಓದಿ. | | |
| speechUnavailable | Reading aloud needs a phone or browser that supports speech. The text is the same. | सुनने के लिए बोलने की सुविधा वाला फ़ोन या ब्राउज़र चाहिए। लिखी बात वही है। | ಕೇಳಲು ಮಾತಿನ ಸೌಲಭ್ಯವಿರುವ ಫೋನ್ ಅಥವಾ ಬ್ರೌಸರ್ ಬೇಕು. ಪಠ್ಯ ಅದೇ ಆಗಿದೆ. | | |
| ownerNote | Hindi and Kannada wording is a first draft pending review by a native speaker. Sandbox data. | हिंदी और कन्नड़ का मसौदा मूल वक्ता की समीक्षा की प्रतीक्षा में है। सैंडबॉक्स डेटा। | ಹಿಂದಿ ಮತ್ತು ಕನ್ನಡದ ಮೊದಲ ಕರಡು ಮೂಲಭಾಷಿಕರ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ. ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ದತ್ತಾಂಶ. | | |

## `assistantText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| title | Ask Kosh | Kosh से पूछें | Kosh ಅನ್ನು ಕೇಳಿ | | |
| close | Close | बंद करें | ಮುಚ್ಚಿ | | |
| topic | Answering from: {topic} | जवाब का आधार: {topic} | ಉತ್ತರದ ಆಧಾರ: {topic} | | |
| noFacts | There are no figures to explain here yet. Open a client or load your books to ask about those figures. | यहाँ अभी समझाने के लिए कोई आँकड़े नहीं हैं। सवाल पूछने के लिए किसी ग्राहक का रिकॉर्ड या अपनी बही खोलें। | ವಿವರಿಸಲು ಇಲ್ಲಿ ಇನ್ನೂ ಅಂಕಿಅಂಶಗಳಿಲ್ಲ. ಪ್ರಶ್ನೆ ಕೇಳಲು ಗ್ರಾಹಕರ ದಾಖಲೆ ಅಥವಾ ನಿಮ್ಮ ಲೆಕ್ಕಪುಸ್ತಕವನ್ನು ತೆರೆಯಿರಿ. | | |
| question | Your question | आपका सवाल | ನಿಮ್ಮ ಪ್ರಶ್ನೆ | | |
| starters | Suggested questions | सुझाए गए सवाल | ಸೂಚಿಸಿದ ಪ್ರಶ್ನೆಗಳು | | |
| starter | What does this figure show: {label}? | यह आँकड़ा क्या बताता है: {label}? | ಈ ಅಂಕಿ ಏನನ್ನು ತೋರಿಸುತ್ತದೆ: {label}? | | |
| send | Send | भेजें | ಕಳುಹಿಸಿ | | |
| asking | Reading the figures… | आँकड़े देख रहे हैं… | ಅಂಕಿಅಂಶಗಳನ್ನು ನೋಡುತ್ತಿದ್ದೇವೆ… | | |
| mic | Speak | बोलें | ಮಾತನಾಡಿ | | |
| micStop | Stop recording | रिकॉर्डिंग रोकें | ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ | | |
| listening | Listening… | सुन रहे हैं… | ಆಲಿಸುತ್ತಿದ್ದೇವೆ… | | |
| micUnsupported | Voice input is unavailable in this browser or language. | इस ब्राउज़र या भाषा में बोलकर सवाल पूछने की सुविधा उपलब्ध नहीं है। | ಈ ಬ್ರೌಸರ್ ಅಥವಾ ಭಾಷೆಯಲ್ಲಿ ಧ್ವನಿ ಮೂಲಕ ಪ್ರಶ್ನೆ ಕೇಳಲು ಸಾಧ್ಯವಿಲ್ಲ. | | |
| micPermission | Allow microphone access in your browser to speak your question. | बोलकर सवाल पूछने के लिए ब्राउज़र में माइक्रोफ़ोन की अनुमति दें। | ಮಾತನಾಡಲು ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಅನುಮತಿ ನೀಡಿ. | | |
| noSpeech | No speech heard. Try speaking again or type your question. | कोई आवाज़ सुनाई नहीं दी। फिर बोलें या सवाल टाइप करें। | ಮಾತು ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಮಾತನಾಡಿ ಅಥವಾ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ. | | |
| micFailed | Voice input failed. Try again or type your question. | आवाज़ दर्ज नहीं हो सकी। फिर कोशिश करें या सवाल टाइप करें। | ಧ್ವನಿ ದಾಖಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ. | | |
| listen | Listen | सुनें | ಕೇಳಿ | | |
| stop | Stop | रोकें | ನಿಲ್ಲಿಸಿ | | |
| autoRead | Read answers aloud | जवाब बोलकर सुनाएँ | ಉತ್ತರಗಳನ್ನು ಓದಿ ಹೇಳಿ | | |
| noVoice | Your device has no voice for this language. | आपके डिवाइस में इस भाषा की आवाज़ उपलब्ध नहीं है। | ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಯ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. | | |
| speechUnavailable | Read-aloud is unavailable in this browser. | इस ब्राउज़र में जवाब सुनने की सुविधा उपलब्ध नहीं है। | ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉತ್ತರವನ್ನು ಓದಿ ಹೇಳುವ ಸೌಲಭ್ಯವಿಲ್ಲ. | | |
| speechFailed | Read-aloud failed. Try listening again. | जवाब सुनाया नहीं जा सका। फिर कोशिश करें। | ಉತ್ತರವನ್ನು ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| signIn | Sign in to ask Kosh. | Kosh से पूछने के लिए साइन इन करें। | Kosh ಅನ್ನು ಕೇಳಲು ಸೈನ್ ಇನ್ ಮಾಡಿ. | | |
| signInLink | Sign in | साइन इन करें | ಸೈನ್ ಇನ್ ಮಾಡಿ | | |
| forbidden | Your account doesn’t have access to Ask Kosh. | आपके खाते को Kosh से सवाल पूछने की अनुमति नहीं है। | ನಿಮ್ಮ ಖಾತೆಗೆ Kosh ಅನ್ನು ಕೇಳಲು ಅನುಮತಿಯಿಲ್ಲ. | | |
| invalid | Ask a question of up to 500 characters about the figures shown. | दिखाए गए आँकड़ों पर अधिकतम 500 अक्षरों का सवाल पूछें। | ತೋರಿಸಿರುವ ಅಂಕಿಅಂಶಗಳ ಕುರಿತು 500 ಅಕ್ಷರಗಳ ಒಳಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ. | | |
| rateLimited | Too many questions. Wait a moment and try again. | बहुत सारे सवाल भेजे गए हैं। थोड़ी देर बाद फिर कोशिश करें। | ಹಲವು ಪ್ರಶ್ನೆಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| network | Couldn’t reach Kosh AI. Check your connection and try again. | Kosh AI से संपर्क नहीं हो सका। इंटरनेट जाँचें और फिर कोशिश करें। | Kosh AI ಸಂಪರ್ಕಿಸಲು ಆಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| timeout | The answer took too long. Try again. | जवाब आने में बहुत देर लगी। फिर कोशिश करें। | ಉತ್ತರಕ್ಕೆ ಹೆಚ್ಚು ಸಮಯ ಹಿಡಿಯಿತು. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| unavailable | An answer is unavailable right now. Try again. | अभी जवाब उपलब्ध नहीं है। फिर कोशिश करें। | ಸದ್ಯಕ್ಕೆ ಉತ್ತರ ಲಭ್ಯವಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| used | Figures used | इस्तेमाल किए गए आँकड़े | ಬಳಸಿದ ಅಂಕಿಅಂಶಗಳು | | |
| footer | Answers come only from the figures on this screen. Not tax advice. Kosh AI never files. | जवाब सिर्फ़ इस स्क्रीन के आँकड़ों पर आधारित हैं। ये टैक्स की सलाह नहीं हैं। Kosh AI कभी रिटर्न नहीं भरता। | ಉತ್ತರಗಳು ಈ ಪರದೆಯ ಅಂಕಿಅಂಶಗಳನ್ನು ಮಾತ್ರ ಆಧರಿಸಿವೆ. ಇದು ತೆರಿಗೆ ಸಲಹೆಯಲ್ಲ. Kosh AI ಎಂದಿಗೂ ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. | | |
| topics.owner | GST status · generated demo data | GST की स्थिति · बनाया गया डेमो डेटा | GST ಸ್ಥಿತಿ · ಸೃಷ್ಟಿಸಿದ ಡೆಮೊ ದತ್ತಾಂಶ | | |
| topics.books | Books results | बही के नतीजे | ಲೆಕ್ಕಪುಸ್ತಕದ ಫಲಿತಾಂಶ | | |
| topics.client | Client record · generated demo data | ग्राहक का रिकॉर्ड · बनाया गया डेमो डेटा | ಗ್ರಾಹಕರ ದಾಖಲೆ · ಸೃಷ್ಟಿಸಿದ ಡೆಮೊ ದತ್ತಾಂಶ | | |
| topics.matrix | Visible Matrix clients · generated demo data | दिख रहे ग्राहक · बनाया गया डेमो डेटा | ಕಾಣಿಸುವ ಗ್ರಾಹಕರು · ಸೃಷ್ಟಿಸಿದ ಡೆಮೊ ದತ್ತಾಂಶ | | |
| labels.tax\_payable | Tax payable | देय टैक्स | ಪಾವತಿಸಬೇಕಾದ ತೆರಿಗೆ | | |
| labels.due\_date | GST due date | GST की आख़िरी तारीख़ | GST ಕೊನೆಯ ದಿನಾಂಕ | | |
| labels.days\_left | Days left to file | रिटर्न भरने के लिए बचे दिन | ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಉಳಿದ ದಿನಗಳು | | |
| labels.missing\_bills | Missing supplier bills | गायब सप्लायर बिल | ಕಾಣದ ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳು | | |
| labels.mismatched\_bills | Mismatched bills | मेल न खाने वाले बिल | ಹೊಂದಿಕೆಯಾಗದ ಬಿಲ್‌ಗಳು | | |
| labels.cash\_coverage | Cash ledger coverage | नकद खाते से चुकाया जा सकने वाला हिस्सा | ನಗದು ಖಾತೆಯಿಂದ ಪಾವತಿಸಬಹುದಾದ ಭಾಗ | | |
| labels.client\_name | Client name | ग्राहक का नाम | ಗ್ರಾಹಕರ ಹೆಸರು | | |
| labels.gstin | GSTIN number | GSTIN नंबर | GSTIN ಸಂಖ್ಯೆ | | |
| labels.net\_gst\_payable | Net GST payable | कुल देय GST | ನಿವ್ವಳ GST ಬಾಕಿ | | |
| labels.exceptions | Open exceptions | खुली समस्याएँ | ಬಗೆಹರಿಯದ ಸಮಸ್ಯೆಗಳು | | |
| labels.ready\_to\_file | Ready to file | रिटर्न भरने के लिए तैयार | ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಸಿದ್ಧ | | |
| labels.exact | Exact matches | पूरी तरह मेल खाते बिल | ಸರಿಯಾಗಿ ಹೊಂದಿದ ಬಿಲ್‌ಗಳು | | |
| labels.fuzzy | Invoice typos | बिल नंबर में टाइपो | ಬಿಲ್ ಸಂಖ್ಯೆಯಲ್ಲಿ ಟೈಪಿಂಗ್ ತಪ್ಪು | | |
| labels.mismatch | Tax mismatches | मेल न खाने वाला टैक्स | ತೆರಿಗೆ ಮೊತ್ತ ಹೊಂದಿಕೆಯಾಗದ ಬಿಲ್‌ಗಳು | | |
| labels.missing\_2b | Invoices missing in 2B | 2B में गायब बिल | 2B ನಲ್ಲಿ ಕಾಣದ ಬಿಲ್‌ಗಳು | | |
| labels.eligible\_itc | Eligible ITC | योग्य ITC | ಅರ್ಹ ITC | | |
| labels.deferred\_itc | Deferred ITC | रुका हुआ ITC | ಮುಂದೂಡಿದ ITC | | |
| labels.visible\_clients | Visible clients | दिख रहे ग्राहक | ಕಾಣಿಸುವ ಗ್ರಾಹಕರು | | |
| labels.ready\_clients | Clients ready to file | रिटर्न भरने के लिए तैयार ग्राहक | ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಸಿದ್ಧವಿರುವ ಗ್ರಾಹಕರು | | |
| labels.trial\_balance | Trial balance balanced | ट्रायल बैलेंस का मिलान | ಟ್ರಯಲ್ ಬ್ಯಾಲೆನ್ಸ್ ಹೊಂದಾಣಿಕೆ | | |
| labels.net\_profit | Net profit or loss | शुद्ध लाभ या नुकसान | ನಿವ್ವಳ ಲಾಭ ಅಥವಾ ನಷ್ಟ | | |
| labels.surplus | Surplus or deficit | अधिशेष या घाटा | ಹೆಚ್ಚುವರಿ ಅಥವಾ ಕೊರತೆ | | |
| labels.savings | Savings or shortfall | बचत या कमी | ಉಳಿತಾಯ ಅಥವಾ ಕೊರತೆ | | |
| labels.total\_income | Total income | कुल आय | ಒಟ್ಟು ಆದಾಯ | | |
| labels.total\_expenses | Total expenses | कुल खर्च | ಒಟ್ಟು ವೆಚ್ಚ | | |
| labels.closing\_stock | Closing stock | बचा हुआ स्टॉक | ಉಳಿದ ದಾಸ್ತಾನು | | |
| labels.cash\_bank | Cash and bank balance | नकद और बैंक बैलेंस | ನಗದು ಮತ್ತು ಬ್ಯಾಂಕ್ ಬಾಕಿ | | |
| labels.total\_assets | Total assets | कुल संपत्ति | ಒಟ್ಟು ಆಸ್ತಿಗಳು | | |
| labels.total\_liabilities | Total liabilities | कुल देनदारियाँ | ಒಟ್ಟು ಹೊಣೆಗಾರಿಕೆಗಳು | | |
| labels.capital | Capital or net worth | पूँजी या शुद्ध संपत्ति | ಬಂಡವಾಳ ಅಥವಾ ನಿವ್ವಳ ಆಸ್ತಿ | | |
