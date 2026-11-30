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
| generatedDemoClients | This client list uses generated demo data. | इस ग्राहक सूची में बनाए गए डेमो रिकॉर्ड हैं। | ಈ ಗ್ರಾಹಕರ ಪಟ್ಟಿಯಲ್ಲಿ ರಚಿಸಿದ ಡೆಮೊ ದಾಖಲೆಗಳಿವೆ. | | |
| generatedDemoData | Generated demo data | बनाया गया डेमो डेटा | ರಚಿಸಿದ ಡೆಮೊ ಡೇಟಾ | | |
| verifyWithServer | Verify with server | सर्वर से जाँचें | ಸರ್ವರ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ | | |
| verifying | Checking with the Kosh engine… | Kosh इंजन से जाँच हो रही है… | Kosh ಎಂಜಿನ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ… | | |
| checkedDemoData | Demo data, checked by the Kosh engine | डेमो डेटा, Kosh इंजन से जाँचा गया | ಡೆಮೊ ಡೇಟಾವನ್ನು Kosh ಎಂಜಿನ್ ಪರಿಶೀಲಿಸಿದೆ | | |
| signInToVerify | Sign in to verify with the server. You can still review the demo invoices. | सर्वर से जाँचने के लिए साइन इन करें। आप डेमो बिल अब भी देख सकते हैं। | ಸರ್ವರ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ. ನೀವು ಡೆಮೊ ಬಿಲ್‌ಗಳನ್ನು ಇನ್ನೂ ನೋಡಬಹುದು. | | |
| verificationForbidden | Server verification requires a CA or owner account. You can still review the demo invoices. | सर्वर से जाँचने के लिए सीए या मालिक का खाता चाहिए। आप डेमो बिल अब भी देख सकते हैं। | ಸರ್ವರ್ ಪರಿಶೀಲನೆಗೆ ಸಿಎ ಅಥವಾ ಮಾಲೀಕರ ಖಾತೆ ಬೇಕು. ನೀವು ಡೆಮೊ ಬಿಲ್‌ಗಳನ್ನು ಇನ್ನೂ ನೋಡಬಹುದು. | | |
| verificationUnavailable | Server verification is unavailable. You can still review the demo invoices. | सर्वर से जाँच अभी उपलब्ध नहीं है। आप डेमो बिल अब भी देख सकते हैं। | ಸರ್ವರ್ ಪರಿಶೀಲನೆ ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಡೆಮೊ ಬಿಲ್‌ಗಳನ್ನು ಇನ್ನೂ ನೋಡಬಹುದು. | | |
| vendorDemoStatus | Vendor / demo status | आपूर्तिकर्ता / डेमो स्थिति | ಪೂರೈಕೆದಾರ / ಡೆಮೊ ಸ್ಥಿತಿ | | |
| serverStatus | Server status | सर्वर की स्थिति | ಸರ್ವರ್ ಸ್ಥಿತಿ | | |
| noServerStatus | No server status returned | सर्वर से कोई स्थिति नहीं मिली | ಸರ್ವರ್‌ನಿಂದ ಸ್ಥಿತಿ ಬಂದಿಲ್ಲ | | |
| reconciliationDisagreement | Differs from demo status | डेमो स्थिति से अलग | ಡೆಮೊ ಸ್ಥಿತಿಗಿಂತ ಭಿನ್ನವಾಗಿದೆ | | |
| eligibleItc | Eligible ITC | पात्र आईटीसी | ಅರ್ಹ ಐಟಿಸಿ | | |
| deferredItc | Deferred ITC | स्थगित आईटीसी | ಮುಂದೂಡಿದ ಐಟಿಸಿ | | |
| clients | Clients | ग्राहक | ಗ್ರಾಹಕರು | | |
| books | Books | खाते | ಖಾತೆಗಳು | | |
| tally | Tally Assistant | Tally सहायक | Tally ಸಹಾಯಕ | | |
| owner | Owner view | मालिक का नज़रिया | ಮಾಲೀಕರ ನೋಟ | | |
| impact | Impact | असर | ಪರಿಣಾಮ | | |
| welcome | Welcome | परिचय | ಪರಿಚಯ | | |
| navigation | Main navigation | मुख्य नेविगेशन | ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್ | | |
| menuOpen | Open menu | मेनू खोलें | ಮೆನು ತೆರೆಯಿರಿ | | |
| menuClose | Close menu | मेनू बंद करें | ಮೆನು ಮುಚ್ಚಿ | | |
| collapseNav | Collapse sidebar | साइडबार समेटें | ಸೈಡ್‌ಬಾರ್ ಮುಚ್ಚಿ | | |
| expandNav | Expand sidebar | साइडबार फैलाएँ | ಸೈಡ್‌ಬಾರ್ ವಿಸ್ತರಿಸಿ | | |
| groupWork | Work | काम | ಕೆಲಸ | | |
| groupViews | Views | नज़रिए | ನೋಟಗಳು | | |
| groupOverview | Overview | अवलोकन | ಅವಲೋಕನ | | |
| groupCompliance | Compliance | अनुपालन | ಅನುಸರಣೆ | | |
| groupAccounting | Accounting | लेखा | ಲೆಕ್ಕಪತ್ರ | | |
| groupTally | Tally | Tally | Tally | | |
| groupInsights | Insights | जानकारी | ಒಳನೋಟಗಳು | | |
| deadlines | Deadlines | अंतिम तिथियाँ | ಕೊನೆಯ ದಿನಾಂಕಗಳು | | |
| msmePayments | MSME payments | MSME भुगतान | MSME ಪಾವತಿಗಳು | | |
| vendorRisk | Vendor risk | आपूर्तिकर्ता जोखिम | ಪೂರೈಕೆದಾರ ಅಪಾಯ | | |
| notebook | Notebook | नोटबुक | ನೋಟ್‌ಬುಕ್ | | |
| summary | Summary | सारांश | ಸಾರಾಂಶ | | |
| statements | Statements | विवरण | ಹೇಳಿಕೆಗಳು | | |
| ledgers | Ledgers and trial balance | खाता बही और तलपट | ಖಾತೆಬಹಿ ಮತ್ತು ತಾಳೆಪಟ್ಟಿ | | |
| journal | Journal | रोज़नामचा | ಜರ್ನಲ್ | | |
| checks | Checks | जाँच | ಪರಿಶೀಲನೆಗಳು | | |
| myBooks | My books | मेरी बही | ನನ್ನ ಪುಸ್ತಕಗಳು | | |
| tallyEntry | Voucher entry | वाउचर प्रविष्टि | ವೌಚರ್ ನಮೂದು | | |
| bankImport | Bank import | बैंक आयात | ಬ್ಯಾಂಕ್ ಆಮದು | | |
| approvals | Approvals | स्वीकृतियाँ | ಅನುಮೋದನೆಗಳು | | |
| tallySetup | Setup | सेटअप | ಸೆಟಪ್ | | |
| connection | Connection | कनेक्शन | ಸಂಪರ್ಕ | | |
| auditTrail | Audit trail | ऑडिट ट्रेल | ಆಡಿಟ್ ಜಾಡು | | |
| signOut | Sign out | साइन आउट | ಸೈನ್ ಔಟ್ | | |
| demoTag | demo | डेमो | ಡೆಮೊ | | |
| brandNote | CA Workbench | सीए वर्कबेंच | ಸಿಎ ವರ್ಕ್‌ಬೆಂಚ್ | | |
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

## `complianceText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| calendarTitle | Compliance deadline calendar | अनुपालन की अंतिम तारीखों का कैलेंडर | ಅನುಸರಣೆ ಗಡುವುಗಳ ಕ್ಯಾಲೆಂಡರ್ | | |
| msmeTitle | MSME 45-day payables tracker | MSME 45-दिन भुगतान ट्रैकर | MSME 45 ದಿನಗಳ ಪಾವತಿ ಪಟ್ಟಿ | | |
| demo | Generated demo data | बनाया गया डेमो डेटा | ರಚಿಸಿದ ಡೆಮೊ ಡೇಟಾ | | |
| added | Session entry | इस सत्र की एंट्री | ಈ ಸೆಷನ್‌ನ ದಾಖಲೆ | | |
| caveat | Verify with your CA; rules change by notification | अपने CA से पुष्टि करें; अधिसूचना से नियम बदलते हैं | ನಿಮ್ಮ CA ಜೊತೆ ಪರಿಶೀಲಿಸಿ; ಅಧಿಸೂಚನೆಯಿಂದ ನಿಯಮಗಳು ಬದಲಾಗುತ್ತವೆ | | |
| asOf | As of {date} | {date} की स्थिति | {date} ರ ಸ್ಥಿತಿ | | |
| month | Due month | देय महीना | ಗಡುವಿನ ತಿಂಗಳು | | |
| batch | Client batch | ग्राहक समूह | ಗ್ರಾಹಕ ಗುಂಪು | | |
| allClients | All clients | सभी ग्राहक | ಎಲ್ಲ ಗ್ರಾಹಕರು | | |
| monthly | Monthly | मासिक | ಮಾಸಿಕ | | |
| form | Form | फ़ॉर्म | ನಮೂನೆ | | |
| allForms | All forms | सभी फ़ॉर्म | ಎಲ್ಲ ನಮೂನೆಗಳು | | |
| advanceTax | Advance tax | अग्रिम कर | ಮುಂಗಡ ತೆರಿಗೆ | | |
| agenda | Deadline agenda | अंतिम तारीखों की सूची | ಗಡುವುಗಳ ಪಟ್ಟಿ | | |
| week | Due this week | इस सप्ताह देय | ಈ ವಾರದ ಗಡುವು | | |
| overdue | Overdue | समय सीमा पार | ಗಡುವು ಮೀರಿದೆ | | |
| next30 | Next 30 days | अगले 30 दिन | ಮುಂದಿನ 30 ದಿನಗಳು | | |
| nextDue | Next due date | अगली देय तारीख | ಮುಂದಿನ ಗಡುವಿನ ದಿನಾಂಕ | | |
| monthOverdue | Selected month | चुना गया महीना | ಆಯ್ದ ತಿಂಗಳು | | |
| weeklyWindow | Today through Sunday | आज से रविवार तक | ಇಂದಿನಿಂದ ಭಾನುವಾರದವರೆಗೆ | | |
| rollingWindow | Includes today | आज सहित | ಇಂದೂ ಸೇರಿ | | |
| dueToday | Due today | आज देय | ಇಂದೇ ಗಡುವು | | |
| dueSoon | Due soon | जल्द देय | ಹತ್ತಿರದ ಗಡುವು | | |
| upcoming | Upcoming | आगामी | ಮುಂಬರುವ ಗಡುವು | | |
| paidOnTime | Paid on time | समय पर भुगतान | ಸಮಯಕ್ಕೆ ಪಾವತಿ | | |
| paidLate | Paid late | देर से भुगतान | ತಡವಾಗಿ ಪಾವತಿ | | |
| notApplicable | Not applicable | लागू नहीं | ಅನ್ವಯಿಸುವುದಿಲ್ಲ | | |
| noDeadlines | No deadlines match the selected month and filters. | चुने गए महीने और फ़िल्टर में कोई अंतिम तारीख नहीं मिली। | ಆಯ್ದ ತಿಂಗಳು ಮತ್ತು ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಗಡುವುಗಳು ಸಿಗಲಿಲ್ಲ. | | |
| calendarNote | Counts are client obligations. Past dates are shown as overdue because the demo tracks schedule dates only. | गिनती ग्राहकों की देनदारियों की है। डेमो में केवल तय तारीखें हैं, इसलिए पिछली तारीखें समय सीमा पार दिखती हैं। | ಎಣಿಕೆಯು ಗ್ರಾಹಕರ ಬಾಧ್ಯತೆಗಳದ್ದು. ಡೆಮೊದಲ್ಲಿ ನಿಗದಿತ ದಿನಾಂಕಗಳು ಮಾತ್ರ ಇವೆ. ಹಿಂದಿನ ದಿನಾಂಕಗಳು ಗಡುವು ಮೀರಿದಂತೆ ಕಾಣುತ್ತವೆ. | | |
| noUpcoming | No upcoming deadlines match these filters. | इन फ़िल्टर में कोई आगामी तारीख नहीं मिली। | ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಹೊಂದುವ ಮುಂದಿನ ಗಡುವುಗಳಿಲ್ಲ. | | |
| weekend | Weekend · stated date retained | सप्ताहांत · तय तारीख बरकरार | ವಾರಾಂತ್ಯ · ನಿಗದಿತ ದಿನಾಂಕವೇ ಅನ್ವಯ | | |
| holiday | Holiday · stated date retained ({name}) | छुट्टी · तय तारीख बरकरार ({name}) | ರಜೆ · ನಿಗದಿತ ದಿನಾಂಕವೇ ಅನ್ವಯ ({name}) | | |
| standard | Standard date | मानक तारीख | ಸಾಮಾನ್ಯ ದಿನಾಂಕ | | |
| extension | Extended from {date} | {date} से बढ़ाई गई | {date} ರಿಂದ ವಿಸ್ತರಿಸಲಾಗಿದೆ | | |
| clientCount | Clients ({count}) | ग्राहक ({count}) | ಗ್ರಾಹಕರು ({count}) | | |
| period | Period {period} | अवधि {period} | ಅವಧಿ {period} | | |
| calculator | Late fee and interest calculator | विलंब शुल्क और ब्याज कैलकुलेटर | ವಿಳಂಬ ಶುಲ್ಕ ಮತ್ತು ಬಡ್ಡಿ ಲೆಕ್ಕ | | |
| nil | Nil return | शून्य रिटर्न | ಶೂನ್ಯ ರಿಟರ್ನ್ | | |
| turnover | Prior-year annual turnover (AATO) | पिछले साल का कुल वार्षिक कारोबार (AATO) | ಹಿಂದಿನ ವರ್ಷದ ಒಟ್ಟು ವಹಿವಾಟು (AATO) | | |
| slabLow | Up to ₹1.5 crore | ₹1.5 करोड़ तक | ₹1.5 ಕೋಟಿ ತನಕ | | |
| slabMiddle | Over ₹1.5 crore to ₹5 crore | ₹1.5 करोड़ से ज़्यादा, ₹5 करोड़ तक | ₹1.5 ಕೋಟಿಗಿಂತ ಹೆಚ್ಚು, ₹5 ಕೋಟಿ ತನಕ | | |
| slabHigh | Over ₹5 crore | ₹5 करोड़ से ज़्यादा | ₹5 ಕೋಟಿಗಿಂತ ಹೆಚ್ಚು | | |
| dueDate | Due date | देय तारीख | ಗಡುವಿನ ದಿನಾಂಕ | | |
| filedOn | Filing date | दाखिल करने की तारीख | ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ | | |
| paidOn | Payment date (optional) | भुगतान की तारीख (वैकल्पिक) | ಪಾವತಿ ದಿನಾಂಕ (ಐಚ್ಛಿಕ) | | |
| cashTax | Net cash tax (₹) | शुद्ध नकद कर (₹) | ನಿವ್ವಳ ನಗದು ತೆರಿಗೆ (₹) | | |
| sameDate | Uses the filing date when blank. | खाली छोड़ने पर दाखिल करने की तारीख ली जाएगी। | ಖಾಲಿ ಬಿಟ್ಟರೆ ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ ಬಳಸಲಾಗುತ್ತದೆ. | | |
| fee | Late fee | विलंब शुल्क | ವಿಳಂಬ ಶುಲ್ಕ | | |
| interest | Interest | ब्याज | ಬಡ್ಡಿ | | |
| total | Total | कुल | ಒಟ್ಟು | | |
| feeFormula | {days} days × {daily} per day, capped at {cap}. | {days} दिन × {daily} प्रति दिन, अधिकतम {cap}। | {days} ದಿನಗಳು × ದಿನಕ್ಕೆ {daily}, ಗರಿಷ್ಠ {cap}. | | |
| interestFormula | {tax} × {rate}% × {days} days ÷ {yearDays}. | {tax} × {rate}% × {days} दिन ÷ {yearDays}। | {tax} × {rate}% × {days} ದಿನಗಳು ÷ {yearDays}. | | |
| noGstr1Interest | GSTR-1 late filing carries a fee only. | GSTR-1 देर से दाखिल करने पर केवल शुल्क लगता है। | GSTR-1 ತಡವಾಗಿ ಸಲ್ಲಿಸಿದರೆ ವಿಳಂಬ ಶುಲ್ಕ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ. | | |
| noNilInterest | A nil return has no net cash tax. | शून्य रिटर्न में नकद कर नहीं है। | ಶೂನ್ಯ ರಿಟರ್ನ್‌ಗೆ ನಗದು ತೆರಿಗೆ ಇಲ್ಲ. | | |
| calcInputError | Enter valid dates and an amount with up to two decimal places. | मान्य तारीखें और अधिकतम दो दशमलव अंकों वाली रकम दर्ज करें। | ಮಾನ್ಯ ದಿನಾಂಕಗಳನ್ನು ಮತ್ತು ಎರಡು ದಶಮಾಂಶಗಳವರೆಗಿನ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ. | | |
| all | All | सभी | ಎಲ್ಲ | | |
| riskFilter | Disallowance risk | कटौती अस्वीकार होने का जोखिम | ಕಡಿತ ನಿರಾಕರಣೆಯ ಅಪಾಯ | | |
| riskBanner | Amount at risk of disallowance if unpaid by 31 March | 31 मार्च तक भुगतान न होने पर कटौती अस्वीकार होने के जोखिम में राशि | ಮಾರ್ಚ್ 31ರೊಳಗೆ ಪಾವತಿಸದಿದ್ದರೆ ಕಡಿತ ನಿರಾಕರಣೆಯ ಅಪಾಯದಲ್ಲಿರುವ ಮೊತ್ತ | | |
| riskAmount | Amount at risk | जोखिम में राशि | ಅಪಾಯದಲ್ಲಿರುವ ಮೊತ್ತ | | |
| taxEffect | Estimated tax effect | अनुमानित कर प्रभाव | ಅಂದಾಜು ತೆರಿಗೆ ಪರಿಣಾಮ | | |
| taxRate | Estimated tax rate (%) | अनुमानित कर दर (%) | ಅಂದಾಜು ತೆರಿಗೆ ದರ (%) | | |
| cutoff | Financial year ends {date} | वित्त वर्ष की अंतिम तारीख {date} | ಹಣಕಾಸು ವರ್ಷ ಮುಗಿಯುವ ದಿನ {date} | | |
| projection | Unpaid balances are projected at year-end. Payments already made late in a later financial year are included. | बकाया का अनुमान वित्त वर्ष के अंत के लिए है। बाद के वित्त वर्ष में किए गए देर के भुगतान भी शामिल हैं। | ವರ್ಷಾಂತ್ಯದಲ್ಲಿ ಬಾಕಿ ಉಳಿಯುವ ಮೊತ್ತದ ಅಂದಾಜು. ನಂತರದ ಹಣಕಾಸು ವರ್ಷದಲ್ಲಿ ತಡವಾಗಿ ಮಾಡಿದ ಪಾವತಿಗಳೂ ಸೇರಿವೆ. | | |
| financialYearEnd | Financial year-end | वित्त वर्ष का अंत | ಹಣಕಾಸು ವರ್ಷದ ಕೊನೆ | | |
| supplierInvoices | Supplier invoices | आपूर्तिकर्ता के बिल | ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳು | | |
| supplier | Supplier | आपूर्तिकर्ता | ಪೂರೈಕೆದಾರ | | |
| invoiceDate | Invoice date | बिल की तारीख | ಬಿಲ್ ದಿನಾಂಕ | | |
| acceptanceDate | Acceptance date (optional) | स्वीकृति की तारीख (वैकल्पिक) | ಸ್ವೀಕಾರ ದಿನಾಂಕ (ಐಚ್ಛಿಕ) | | |
| status | Status | स्थिति | ಸ್ಥಿತಿ | | |
| days | Days left / overdue | शेष दिन / देरी | ಉಳಿದ / ತಡವಾದ ದಿನಗಳು | | |
| daysLeft | {days} days left | {days} दिन शेष | {days} ದಿನಗಳು ಉಳಿದಿವೆ | | |
| daysOverdue | {days} days overdue | {days} दिन की देरी | {days} ದಿನ ತಡ | | |
| dueDetails | Due date calculation | देय तारीख की गणना | ಗಡುವಿನ ಲೆಕ್ಕಾಚಾರ | | |
| taxable | Taxable invoice value (₹) | बिल का कर योग्य मूल्य (₹) | ಬಿಲ್‌ನ ತೆರಿಗೆಗೆ ಒಳಪಡುವ ಮೌಲ್ಯ (₹) | | |
| noInvoices | No invoices match this filter. | इस फ़िल्टर में कोई बिल नहीं मिला। | ಈ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದುವ ಬಿಲ್ ಸಿಗಲಿಲ್ಲ. | | |
| noAgreement | No written agreement | लिखित समझौता नहीं | ಲಿಖಿತ ಒಪ್ಪಂದ ಇಲ್ಲ | | |
| written | Written agreement | लिखित समझौता | ಲಿಖಿತ ಒಪ್ಪಂದ | | |
| writtenDays | Agreed credit days | तय उधार अवधि (दिन) | ಒಪ್ಪಿದ ಸಾಲದ ದಿನಗಳು | | |
| term | {date} acceptance + {days} days = {due} | {date} की स्वीकृति + {days} दिन = {due} | {date} ರಂದು ಸ್ವೀಕಾರ + {days} ದಿನಗಳು = {due} | | |
| capped | The written term is capped at {days} days. | लिखित समझौते की अधिकतम अवधि {days} दिन है। | ಲಿಖಿತ ಅವಧಿಯ ಗರಿಷ್ಠ ಮಿತಿ {days} ದಿನಗಳು. | | |
| exclusion | Applies to Udyam-registered micro and small manufacturers or service providers. | उद्यम-पंजीकृत सूक्ष्म और लघु निर्माताओं या सेवा प्रदाताओं पर लागू। | ಉದ್ಯಮ್ ನೋಂದಾಯಿತ ಸೂಕ್ಷ್ಮ ಮತ್ತು ಸಣ್ಣ ತಯಾರಕರು ಅಥವಾ ಸೇವಾ ಪೂರೈಕೆದಾರರಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. | | |
| paidDate | Payment date | भुगतान की तारीख | ಪಾವತಿ ದಿನಾಂಕ | | |
| unpaid | Unpaid | भुगतान बाकी | ಪಾವತಿ ಬಾಕಿ | | |
| addInvoice | Add supplier invoice | आपूर्तिकर्ता का बिल जोड़ें | ಪೂರೈಕೆದಾರರ ಬಿಲ್ ಸೇರಿಸಿ | | |
| saveInvoice | Save invoice | बिल सहेजें | ಬಿಲ್ ಉಳಿಸಿ | | |
| saved | Invoice added. | बिल जोड़ दिया गया। | ಬಿಲ್ ಸೇರಿಸಲಾಗಿದೆ. | | |
| storageError | Invoice added for this visit. Session storage is unavailable. | बिल इस विज़िट के लिए जुड़ा। सत्र स्टोरेज उपलब्ध नहीं है। | ಈ ಭೇಟಿಗೆ ಬಿಲ್ ಸೇರಿಸಲಾಗಿದೆ. ಸೆಷನ್ ಸಂಗ್ರಹ ಲಭ್ಯವಿಲ್ಲ. | | |
| invalidInvoice | Check the amount, credit term and date order. | रकम, उधार अवधि और तारीखों का क्रम जाँचें। | ಮೊತ್ತ, ಸಾಲದ ದಿನಗಳು ಮತ್ತು ದಿನಾಂಕಗಳ ಕ್ರಮವನ್ನು ಪರಿಶೀಲಿಸಿ. | | |
| supplierType | Supplier type | आपूर्तिकर्ता का प्रकार | ಪೂರೈಕೆದಾರರ ವಿಧ | | |
| manufacturer | Manufacturer | निर्माता | ತಯಾರಕ | | |
| service | Service provider | सेवा प्रदाता | ಸೇವಾ ಪೂರೈಕೆದಾರ | | |
| trader | Trader | व्यापारी | ವ್ಯಾಪಾರಿ | | |
| supplierSize | Supplier size | आपूर्तिकर्ता का आकार | ಪೂರೈಕೆದಾರರ ಗಾತ್ರ | | |
| micro | Micro | सूक्ष्म | ಸೂಕ್ಷ್ಮ | | |
| small | Small | लघु | ಸಣ್ಣ | | |
| medium | Medium | मध्यम | ಮಧ್ಯಮ | | |
| large | Large | बड़ा | ದೊಡ್ಡ | | |
| udyam | Udyam registered | उद्यम पंजीकृत | ಉದ್ಯಮ್ ನೋಂದಾಯಿತ | | |
| asOfInput | Assessment date | आकलन की तारीख | ಮೌಲ್ಯಮಾಪನ ದಿನಾಂಕ | | |
| rateError | Enter a rate from 0 to 100 with up to two decimal places. | 0 से 100 तक की दर दर्ज करें, अधिकतम दो दशमलव अंक। | 0 ರಿಂದ 100 ರವರೆಗೆ, ಎರಡು ದಶಮಾಂಶಗಳ ಒಳಗೆ ದರ ನಮೂದಿಸಿ. | | |
| showInterest | Show indicative MSMED interest | संकेतात्मक MSMED ब्याज दिखाएँ | ಸೂಚಕ MSMED ಬಡ್ಡಿ ತೋರಿಸಿ | | |
| bankRate | Bank rate (%) | बैंक दर (%) | ಬ್ಯಾಂಕ್ ದರ (%) | | |
| indicativeInterest | Indicative MSMED interest | संकेतात्मक MSMED ब्याज | ಸೂಚಕ MSMED ಬಡ್ಡಿ | | |
| bankNote | Uses three times the entered bank rate, compounded with monthly rests. | दर्ज बैंक दर की तीन गुना दर पर हर महीने चक्रवृद्धि ब्याज। | ನಮೂದಿಸಿದ ಬ್ಯಾಂಕ್ ದರದ ಮೂರು ಪಟ್ಟು ದರದಲ್ಲಿ ಪ್ರತಿ ತಿಂಗಳು ಚಕ್ರಬಡ್ಡಿ. | | |
| acceptanceDefault | Uses the invoice date when blank. | खाली छोड़ने पर बिल की तारीख ली जाएगी। | ಖಾಲಿ ಬಿಟ್ಟರೆ ಬಿಲ್ ದಿನಾಂಕ ಬಳಸಲಾಗುತ್ತದೆ. | | |
| paymentDefault | Leave blank for unpaid invoices. | बकाया बिलों के लिए खाली छोड़ें। | ಬಾಕಿ ಬಿಲ್‌ಗಳಿಗೆ ಖಾಲಿ ಬಿಡಿ. | | |
| loading | Preparing compliance records… | अनुपालन रिकॉर्ड तैयार हो रहे हैं… | ಅನುಸರಣೆ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗುತ್ತಿವೆ… | | |
| invoiceCount | Invoice count | बिलों की संख्या | ಬಿಲ್‌ಗಳ ಸಂಖ್ಯೆ | | |
| riskInvoiceCount | Invoices at financial-year risk | वित्त वर्ष के जोखिम वाले बिल | ಹಣಕಾಸು ವರ್ಷದ ಅಪಾಯದಲ್ಲಿರುವ ಬಿಲ್‌ಗಳು | | |

## `vendorText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| title | Vendor risk scorecard | आपूर्तिकर्ता जोखिम स्कोरकार्ड | ಪೂರೈಕೆದಾರರ ಅಪಾಯ ಸ್ಕೋರ್‌ಕಾರ್ಡ್ | | |
| demo | Generated demo data | जनरेट किया गया डेमो डेटा | ರಚಿಸಿದ ಡೆಮೊ ಡೇಟಾ | | |
| description | See which suppliers account for ITC at risk from missing or mismatched GSTR-2B invoices. | देखें कि GSTR-2B में गायब या बेमेल बिलों से किन आपूर्तिकर्ताओं के कारण ITC जोखिम में है। | GSTR-2B ಯಲ್ಲಿ ಕಾಣೆಯಾಗಿರುವ ಅಥವಾ ಹೊಂದಿಕೆಯಾಗದ ಬಿಲ್‌ಗಳಿಂದ ಯಾವ ಪೂರೈಕೆದಾರರ ITC ಅಪಾಯದಲ್ಲಿದೆ ಎಂದು ನೋಡಿ. | | |
| tracked | Vendors tracked | निगरानी में आपूर्तिकर्ता | ಗಮನಿಸಿದ ಪೂರೈಕೆದಾರರು | | |
| atRisk | ITC at risk | जोखिम में ITC | ಅಪಾಯದಲ್ಲಿರುವ ITC | | |
| highRisk | High-risk vendors | उच्च जोखिम वाले आपूर्तिकर्ता | ಹೆಚ್ಚಿನ ಅಪಾಯದ ಪೂರೈಕೆದಾರರು | | |
| clients | Clients affected | प्रभावित ग्राहक | ಬಾಧಿತ ಗ್ರಾಹಕರು | | |
| ranking | Vendors ranked by ITC at risk | ITC जोखिम के अनुसार आपूर्तिकर्ता | ITC ಅಪಾಯದ ಆಧಾರದ ಮೇಲೆ ಪೂರೈಕೆದಾರರು | | |
| search | Search by vendor name or GSTIN | आपूर्तिकर्ता के नाम या GSTIN से खोजें | ಪೂರೈಕೆದಾರರ ಹೆಸರು ಅಥವಾ GSTIN ಮೂಲಕ ಹುಡುಕಿ | | |
| tier | Risk tier | जोखिम स्तर | ಅಪಾಯದ ಹಂತ | | |
| all | All tiers | सभी स्तर | ಎಲ್ಲ ಹಂತಗಳು | | |
| Reliable | Reliable | विश्वसनीय | ವಿಶ್ವಾಸಾರ್ಹ | | |
| Watch | Watch | नज़र रखें | ಗಮನಿಸಿ | | |
| High risk | High risk | उच्च जोखिम | ಹೆಚ್ಚಿನ ಅಪಾಯ | | |
| vendor | Vendor / GSTIN | आपूर्तिकर्ता / GSTIN | ಪೂರೈಕೆದಾರ / GSTIN | | |
| invoices | Invoices | बिल | ಬಿಲ್‌ಗಳು | | |
| taxable | Taxable value | कर योग्य मूल्य | ತೆರಿಗೆಗೆ ಒಳಪಡುವ ಮೌಲ್ಯ | | |
| tax | Tax | कर | ತೆರಿಗೆ | | |
| score | Filing reliability | फ़ाइलिंग की विश्वसनीयता | ಸಲ್ಲಿಕೆಯ ವಿಶ್ವಾಸಾರ್ಹತೆ | | |
| formula | The score weights invoices by taxable value. Multiply the exact-match share by 100, subtract 25 times the missing share, then round and limit the result to 0–100. If the total value is zero, use invoice counts. Reliable starts at 85 and Watch starts at 60. | स्कोर में बिलों के कर योग्य मूल्य का भार है। सटीक मिलान के हिस्से को 100 से गुणा करें, गायब हिस्से का 25 गुना घटाएँ, फिर पूर्णांक को 0–100 में रखें। कुल मूल्य शून्य हो तो बिलों की संख्या लें। विश्वसनीय 85 से और नज़र रखें 60 से शुरू होता है। | ಸ್ಕೋರ್ ಬಿಲ್‌ಗಳ ತೆರಿಗೆಗೆ ಒಳಪಡುವ ಮೌಲ್ಯವನ್ನು ಆಧರಿಸಿದೆ. ನಿಖರ ಹೊಂದಿಕೆಯ ಪಾಲನ್ನು 100 ರಿಂದ ಗುಣಿಸಿ, ಕಾಣೆಯಾದ ಪಾಲಿನ 25 ಪಟ್ಟು ಕಳೆಯಿರಿ. ಫಲಿತಾಂಶವನ್ನು ಪೂರ್ಣಾಂಕಕ್ಕೆ ಸುತ್ತುಗೊಳಿಸಿ 0–100 ಕ್ಕೆ ಮಿತಿಗೊಳಿಸಿ. ಒಟ್ಟು ಮೌಲ್ಯ ಶೂನ್ಯವಾದರೆ ಬಿಲ್‌ಗಳ ಸಂಖ್ಯೆಯನ್ನು ಬಳಸಿ. ವಿಶ್ವಾಸಾರ್ಹ ಹಂತ 85 ರಿಂದ ಮತ್ತು ಗಮನಿಸಿ ಹಂತ 60 ರಿಂದ ಆರಂಭವಾಗುತ್ತದೆ. | | |
| EXACT | Exact | सटीक | ನಿಖರ | | |
| FUZZY | Near match | करीबी मिलान | ಸುಮಾರು ಹೊಂದಿಕೆ | | |
| MISMATCH | Mismatch | बेमेल | ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ | | |
| MISSING\_2B | Missing in 2B | 2B में गायब | 2B ಯಲ್ಲಿ ಕಾಣೆಯಾಗಿದೆ | | |
| actions | Actions | कार्रवाई | ಕ್ರಮಗಳು | | |
| chase | Chase | याद दिलाएँ | ನೆನಪಿಸಿ | | |
| details | Affected clients and invoices | प्रभावित ग्राहक और बिल | ಬಾಧಿತ ಗ್ರಾಹಕರು ಮತ್ತು ಬಿಲ್‌ಗಳು | | |
| none | No vendors match your filters. | इन फ़िल्टर से कोई आपूर्तिकर्ता नहीं मिला। | ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಯಾವುದೇ ಪೂರೈಕೆದಾರ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ. | | |
| more | Show more | और दिखाएँ | ಇನ್ನಷ್ಟು ತೋರಿಸಿ | | |
| draft | Reminder draft | रिमाइंडर का मसौदा | ನೆನಪೋಲೆಯ ಕರಡು | | |
| draftOnly | Copy and review this draft. Kosh AI never sends it. | मसौदा कॉपी करें और पढ़ें। Kosh AI इसे नहीं भेजता। | ಈ ಕರಡನ್ನು ನಕಲಿಸಿ ಪರಿಶೀಲಿಸಿ. Kosh AI ಇದನ್ನು ಕಳುಹಿಸುವುದಿಲ್ಲ. | | |
| copy | Copy reminder | रिमाइंडर कॉपी करें | ನೆನಪೋಲೆಯನ್ನು ನಕಲಿಸಿ | | |
| copied | Reminder copied. | रिमाइंडर कॉपी हुआ। | ನೆನಪೋಲೆಯನ್ನು ನಕಲಿಸಲಾಗಿದೆ. | | |
| copyFailed | Select the draft text and copy it manually. | मसौदे का टेक्स्ट चुनकर कॉपी करें। | ಕರಡು ಪಠ್ಯವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ನಕಲಿಸಿ. | | |
| greeting | Hello | नमस्ते | ನಮಸ್ಕಾರ | | |
| reminderRequest | Could you please check the following invoices against your GST filing and confirm when any missing or mismatched details will be corrected so they appear correctly in GSTR-2B? | कृपया इन बिलों को अपनी GST फ़ाइलिंग से मिलाएँ और बताएँ कि गायब या बेमेल विवरण कब सुधारे जाएँगे, ताकि वे GSTR-2B में सही दिखें। | ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಬಿಲ್‌ಗಳನ್ನು ನಿಮ್ಮ GST ಸಲ್ಲಿಕೆಯೊಂದಿಗೆ ಹೋಲಿಸಿ. ಕಾಣೆಯಾದ ಅಥವಾ ಹೊಂದಿಕೆಯಾಗದ ವಿವರಗಳು GSTR-2B ಯಲ್ಲಿ ಸರಿಯಾಗಿ ಕಾಣುವಂತೆ ಯಾವಾಗ ತಿದ್ದಲಾಗುತ್ತದೆ ಎಂದು ತಿಳಿಸಿ. | | |
| reminderThanks | Thank you. | धन्यवाद। | ಧನ್ಯವಾದಗಳು. | | |

## `auditText.ts`

| key | English | Hindi | Kannada | Reviewer verdict (OK / change) | Suggested wording |
| --- | --- | --- | --- | --- | --- |
| title | Audit trail | ऑडिट ट्रेल | ಆಡಿಟ್ ದಾಖಲೆ | | |
| proof | The hash chain detects changes to recorded entries or gaps between them. | हैश चेन दर्ज प्रविष्टियों में बदलाव या उनके बीच की कमी का पता लगाती है। | ದಾಖಲಾದ ನಮೂದುಗಳಲ್ಲಿನ ಬದಲಾವಣೆಗಳನ್ನು ಅಥವಾ ಅವುಗಳ ನಡುವಿನ ಕೊರತೆಯನ್ನು ಹ್ಯಾಶ್ ಸರಪಳಿ ಪತ್ತೆ ಮಾಡುತ್ತದೆ. | | |
| limit | It does not prove the recorded information was true. | यह साबित नहीं करती कि दर्ज जानकारी सच थी। | ದಾಖಲಿಸಿದ ಮಾಹಿತಿ ನಿಜವಾಗಿತ್ತು ಎಂದು ಇದು ಸಾಬೀತುಪಡಿಸುವುದಿಲ್ಲ. | | |
| entries | Entries | प्रविष्टियाँ | ನಮೂದುಗಳು | | |
| status | Chain status | चेन की स्थिति | ಸರಪಳಿಯ ಸ್ಥಿತಿ | | |
| last | Last action time | आखिरी कार्रवाई का समय | ಕೊನೆಯ ಕ್ರಿಯೆಯ ಸಮಯ | | |
| verified | Verified | सत्यापित | ಪರಿಶೀಲಿಸಲಾಗಿದೆ | | |
| broken | Broken at #{n} | #{n} पर टूटी | #{n} ರಲ್ಲಿ ಮುರಿದಿದೆ | | |
| unknownBreak | Broken | टूटी | ಮುರಿದಿದೆ | | |
| time | Time | समय | ಸಮಯ | | |
| actor | Actor role | भूमिका | ಕರ್ತೃ ಪಾತ್ರ | | |
| action | Action type | कार्रवाई का प्रकार | ಕ್ರಿಯೆಯ ವಿಧ | | |
| timeline | Timeline | समयरेखा | ಕಾಲಕ್ರಮ | | |
| search | Search audit events | ऑडिट इवेंट खोजें | ಆಡಿಟ್ ಘಟನೆಗಳನ್ನು ಹುಡುಕಿ | | |
| all | All actions | सभी कार्रवाइयाँ | ಎಲ್ಲ ಕ್ರಿಯೆಗಳು | | |
| details | Details | विवरण | ವಿವರಗಳು | | |
| hash | Entry hash | प्रविष्टि हैश | ನಮೂದಿನ ಹ್ಯಾಶ್ | | |
| previous | Previous hash | पिछला हैश | ಹಿಂದಿನ ಹ್ಯಾಶ್ | | |
| verify | Verify chain now | चेन अभी सत्यापित करें | ಸರಪಳಿಯನ್ನು ಈಗ ಪರಿಶೀಲಿಸಿ | | |
| verifying | Verifying… | सत्यापित हो रहा है… | ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ… | | |
| loading | Loading audit trail… | ऑडिट ट्रेल लोड हो रहा है… | ಆಡಿಟ್ ದಾಖಲೆ ತೆರೆಯಲಾಗುತ್ತಿದೆ… | | |
| signIn | Sign in with an owner or CA account to view the live audit trail. The demo workspace has no live audit trail. | लाइव ऑडिट ट्रेल देखने के लिए मालिक या CA खाते से साइन इन करें। डेमो वर्कस्पेस में लाइव ऑडिट ट्रेल उपलब्ध नहीं है। | ಲೈವ್ ಆಡಿಟ್ ದಾಖಲೆ ನೋಡಲು ಮಾಲೀಕರ ಅಥವಾ CA ಖಾತೆಯಿಂದ ಸೈನ್ ಇನ್ ಮಾಡಿ. ಡೆಮೊ ಕಾರ್ಯಕ್ಷೇತ್ರದಲ್ಲಿ ಲೈವ್ ಆಡಿಟ್ ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ. | | |
| forbidden | An owner or CA account can access this audit trail. | मालिक या CA का खाता इस ऑडिट ट्रेल को देख सकता है। | ಮಾಲೀಕರ ಅಥವಾ CA ಖಾತೆಗೆ ಈ ಆಡಿಟ್ ದಾಖಲೆಯನ್ನು ನೋಡುವ ಪ್ರವೇಶವಿದೆ. | | |
| loadFailed | Could not refresh the audit trail. | ऑडिट ट्रेल रीफ़्रेश नहीं हो सका। | ಆಡಿಟ್ ದಾಖಲೆಯನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. | | |
| verifyFailed | Could not verify the chain. Try again. | चेन सत्यापित नहीं हो सकी। फिर कोशिश करें। | ಸರಪಳಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. | | |
| retry | Retry | फिर कोशिश करें | ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ | | |
| empty | No audit events yet. | अभी कोई ऑडिट इवेंट नहीं है। | ಇನ್ನೂ ಆಡಿಟ್ ಘಟನೆಗಳಿಲ್ಲ. | | |
| noMatch | No events match your filters. | इन फ़िल्टर से कोई इवेंट नहीं मिला। | ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಯಾವುದೇ ಘಟನೆ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ. | | |
| more | Show more | और दिखाएँ | ಇನ್ನಷ್ಟು ತೋರಿಸಿ | | |
| signInLink | Sign in | साइन इन करें | ಸೈನ್ ಇನ್ | | |
