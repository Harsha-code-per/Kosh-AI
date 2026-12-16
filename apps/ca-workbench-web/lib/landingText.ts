export type LandLang = "en" | "hi" | "kn";
export const LAND_LANGS: { code: LandLang; label: string }[] = [{ code: "en", label: "EN" }, { code: "hi", label: "हिं" }, { code: "kn", label: "ಕನ್ನಡ" }];
type LandingText = {
  navFlow: string; navProduct: string; navProof: string; signIn: string; demo: string; start: string;
  skip: string; navLabel: string; homeLabel: string; languageLabel: string; filmLabel: string; posterLabel: string; h1a: string; h1b: string; lede: string;
  beats: readonly [string, string, string]; statement: string; riseTitle: string; riseBody: string; sandbox: string;
  kpi: readonly [string, string, string, string]; due: string; agentsTitle: string;
  agents: readonly [AgentText, AgentText, AgentText, AgentText, AgentText]; flowTitle: string; steps: readonly [string, string, string, string, string, string, string, string]; proofTitle: string; proof: readonly [AgentText, AgentText, AgentText, AgentText];
  closeTitle: string; closeBody: string; foot: string;
  menu: string; pause: string; play: string;
};
type AgentText = { title: string; body: string };

/** Every user-facing word on the landing page. Hindi and Kannada are first drafts awaiting native-speaker review. */
export const LAND = {
  en: {
    skip: "Skip to content", navLabel: "Main", homeLabel: "Kosh AI home", languageLabel: "Language",
    filmLabel: "Bills on a shop counter settle into a ledger, ending with a human stamp.", posterLabel: "A ledger with bills settled into rows and one vermilion stamp",
    navFlow: "How it works", navProduct: "Product", navProof: "Security", signIn: "Sign in", demo: "See the demo", start: "Start free",
    h1a: "The work arrives done.", h1b: "A human files.",
    lede: "Kosh AI reads the bills, does the arithmetic, chases the suppliers and explains it all in the owner's language. Then it stops, and a person stamps it.",
    beats: ["Bills pile up in a bag, a chat, a shoebox.", "Kosh AI threads each one to the ledger and checks the arithmetic.", "One person reads it, and stamps it. Nothing files itself."],
    statement: "A shop owner should never need to understand GSTR-2B, Rule 37 or Section 194C to stay compliant.", riseTitle: "Eighty clients. One queue.",
    riseBody: "The CA sees every client ranked by deadline and exceptions, and opens only what needs a human.", sandbox: "Example practice. Figures are illustrative.",
    kpi: ["Clients", "Ready to file", "With exceptions", "Total exceptions"], due: "Due", agentsTitle: "What Kosh does for you",
    agents: [
      { title: "Read the bill", body: "Send a bill photo on WhatsApp or upload a PDF. Kosh reads it, checks the GSTIN and flags anything it is unsure of. During the pilot, bills go to our WhatsApp number +1 555 635 6331, which Meta limits to phones registered with Kosh." },
      { title: "Check the arithmetic", body: "GST, TDS and e-way bill validity are worked out by fixed tax rules. AI never does the sums." },
      { title: "Nudge the supplier", body: "Kosh matches bills with GSTR-2B and reminds suppliers about missing entries: at most three reminders a bill, 48 hours apart." },
      { title: "Explain in the owner's language", body: "Owners get a plain summary in English, Hindi or Kannada, using only the figures Kosh worked out." },
      { title: "Stop for a human", body: "Everything waits as a draft. Nothing is filed until a person approves it with a one-time OTP." },
    ], flowTitle: "Eight steps. You touch two.",
    steps: ["Bills arrive", "Read the bill", "Match with GSTR‑2B", "Chase the supplier", "Check the rest", "Explain simply", "Human approves", "Save, never file"], proofTitle: "Built to be trusted with your clients' books",
    proof: [
      { title: "Nothing files itself", body: "Every return, Tally entry and supplier message waits for a person. Filing needs the taxpayer's own OTP." },
      { title: "Client details stay masked", body: "Client names and GSTINs are masked before any AI service sees a bill." },
      { title: "Every action is on record", body: "A tamper-evident audit trail shows who approved what, and when." },
      { title: "Each practice sees only its clients", body: "Client data is kept apart in the database. A CA sees a business only after its owner accepts the link." },
    ],
    closeTitle: "Compliance that arrives done.", closeBody: "Free for business owners. CAs can start with up to five clients at no cost.",
    menu: "Menu", pause: "Pause film", play: "Play film",
    foot: "Kosh AI prepares GST work for review. Nothing is filed or sent without your approval. Not tax or legal advice.",
  },
  hi: {
    skip: "मुख्य सामग्री पर जाएँ", navLabel: "मुख्य नेविगेशन", homeLabel: "Kosh AI मुख्य पृष्ठ", languageLabel: "भाषा",
    filmLabel: "दुकान के काउंटर के बिल खाते में जुड़ते हैं और अंत में इंसान मोहर लगाता है।", posterLabel: "खाते की पंक्तियों में सजे बिल और एक सिंदूरी मोहर",
    navFlow: "कैसे काम करता है", navProduct: "प्रोडक्ट", navProof: "सुरक्षा", signIn: "साइन इन", demo: "डेमो देखें", start: "मुफ़्त शुरू करें",
    h1a: "काम पूरा होकर आता है।", h1b: "फाइल इंसान करता है।",
    lede: "Kosh AI बिल पढ़ता है, हिसाब करता है, सप्लायर को याद दिलाता है और सब कुछ मालिक की भाषा में समझाता है। फिर रुक जाता है, और एक इंसान मोहर लगाता है।",
    beats: ["बिल थैले, चैट और जूतों के डिब्बे में जमा होते रहते हैं।", "Kosh AI हर बिल को खाते से जोड़ता है और हिसाब जाँचता है।", "एक व्यक्ति पढ़ता है और मोहर लगाता है। कुछ भी अपने आप फाइल नहीं होता।"],
    statement: "दुकानदार को GSTR-2B, नियम 37 या धारा 194C समझे बिना भी नियमों का पालन कर पाना चाहिए।", riseTitle: "अस्सी ग्राहक। एक कतार।",
    riseBody: "CA हर ग्राहक को आख़िरी तारीख़ और गड़बड़ियों के क्रम में देखता है और सिर्फ़ वही खोलता है जहाँ इंसान चाहिए।", sandbox: "उदाहरण प्रैक्टिस। आँकड़े सिर्फ़ उदाहरण हैं।",
    kpi: ["ग्राहक", "फाइल के लिए तैयार", "गड़बड़ी वाले", "कुल गड़बड़ियाँ"], due: "अंतिम तिथि", agentsTitle: "Kosh आपके लिए क्या करता है",
    agents: [
      { title: "बिल पढ़ना", body: "WhatsApp पर बिल की फोटो भेजें या PDF अपलोड करें। Kosh उसे पढ़ता है, GSTIN जाँचता है और जिस पर पक्का नहीं है उसे चिह्नित करता है। पायलट के दौरान WhatsApp, Meta के टेस्ट नंबर (+1 555 635 6331) पर चलता है, जो सिर्फ़ Kosh में पंजीकृत फ़ोन से बिल लेता है।" },
      { title: "हिसाब जाँचना", body: "GST, TDS और ई-वे बिल की वैधता तय कर नियमों से निकाली जाती है। AI कभी हिसाब नहीं करता।" },
      { title: "सप्लायर को याद दिलाना", body: "Kosh बिलों का GSTR-2B से मिलान करता है और छूटी प्रविष्टियों के लिए सप्लायर को याद दिलाता है: प्रति बिल अधिकतम तीन बार, 48 घंटे के अंतर से।" },
      { title: "मालिक की भाषा में समझाना", body: "मालिक को अंग्रेज़ी, हिंदी या कन्नड़ में सरल सारांश मिलता है, सिर्फ़ Kosh के निकाले आँकड़ों से।" },
      { title: "इंसान की मंज़ूरी के लिए रुकना", body: "सब कुछ ड्राफ्ट के रूप में रुका रहता है। जब तक कोई व्यक्ति एक बार के OTP से मंज़ूरी न दे, कुछ फाइल नहीं होता।" },
    ], flowTitle: "आठ कदम। आप सिर्फ़ दो करते हैं।",
    steps: ["बिल आते हैं", "बिल पढ़ना", "GSTR-2B से मिलान", "सप्लायर को याद दिलाना", "बाकी जाँच", "सरल भाषा में समझाना", "इंसान मंज़ूर करता है", "सहेजता है, फाइल कभी नहीं करता"], proofTitle: "आपके ग्राहकों के खातों के लिए भरोसेमंद",
    proof: [
      { title: "कुछ भी अपने आप फाइल नहीं होता", body: "हर रिटर्न, Tally एंट्री और सप्लायर संदेश किसी व्यक्ति का इंतज़ार करता है। फाइल करने के लिए करदाता का अपना OTP चाहिए।" },
      { title: "ग्राहक की जानकारी छिपी रहती है", body: "किसी भी AI सेवा के बिल देखने से पहले ग्राहक के नाम और GSTIN छिपा दिए जाते हैं।" },
      { title: "हर काम दर्ज होता है", body: "छेड़छाड़ पकड़ने वाला ऑडिट रिकॉर्ड दिखाता है कि किसने क्या और कब मंज़ूर किया।" },
      { title: "हर प्रैक्टिस को सिर्फ़ अपने ग्राहक दिखते हैं", body: "ग्राहकों का डेटा डेटाबेस में अलग रखा जाता है। मालिक के लिंक स्वीकार करने के बाद ही CA उस व्यापार को देख पाता है।" },
    ],
    closeTitle: "काम पूरा होकर आता है।", closeBody: "व्यापार मालिकों के लिए मुफ़्त। CA पाँच ग्राहकों तक बिना शुल्क शुरू कर सकते हैं।",
    menu: "मेन्यू", pause: "फिल्म रोकें", play: "फिल्म चलाएँ",
    foot: "Kosh AI GST का काम समीक्षा के लिए तैयार करता है। आपकी मंज़ूरी के बिना कुछ भी फाइल या भेजा नहीं जाता। यह कर या कानूनी सलाह नहीं है।",
  },
  kn: {
    skip: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ", navLabel: "ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್", homeLabel: "Kosh AI ಮುಖಪುಟ", languageLabel: "ಭಾಷೆ",
    filmLabel: "ಅಂಗಡಿಯ ಕೌಂಟರ್‌ನ ಬಿಲ್‌ಗಳು ಲೆಕ್ಕದ ಪುಸ್ತಕಕ್ಕೆ ಸೇರುತ್ತವೆ, ಕೊನೆಯಲ್ಲಿ ಮನುಷ್ಯರು ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ.", posterLabel: "ಸಾಲುಗಳಲ್ಲಿ ಜೋಡಿಸಿದ ಬಿಲ್‌ಗಳು ಮತ್ತು ಒಂದು ಕೆಂಪು ಮುದ್ರೆ ಇರುವ ಲೆಕ್ಕದ ಪುಸ್ತಕ",
    navFlow: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ", navProduct: "ಉತ್ಪನ್ನ", navProof: "ಭದ್ರತೆ", signIn: "ಸೈನ್ ಇನ್", demo: "ಡೆಮೊ ನೋಡಿ", start: "ಉಚಿತವಾಗಿ ಆರಂಭಿಸಿ",
    h1a: "ಕೆಲಸ ಮುಗಿದು ಬರುತ್ತದೆ.", h1b: "ಸಲ್ಲಿಸುವುದು ಮನುಷ್ಯ.",
    lede: "Kosh AI ಬಿಲ್‌ಗಳನ್ನು ಓದುತ್ತದೆ, ಲೆಕ್ಕ ಮಾಡುತ್ತದೆ, ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುತ್ತದೆ ಮತ್ತು ಎಲ್ಲವನ್ನೂ ಮಾಲೀಕರ ಭಾಷೆಯಲ್ಲಿ ವಿವರಿಸುತ್ತದೆ. ನಂತರ ನಿಲ್ಲುತ್ತದೆ, ಮತ್ತು ಒಬ್ಬ ವ್ಯಕ್ತಿ ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ.",
    beats: ["ಬಿಲ್‌ಗಳು ಚೀಲ, ಚಾಟ್ ಮತ್ತು ಶೂ ಡಬ್ಬದಲ್ಲಿ ಕೂಡುತ್ತಲೇ ಇರುತ್ತವೆ.", "Kosh AI ಪ್ರತಿ ಬಿಲ್ ಅನ್ನು ಖಾತೆಗೆ ಜೋಡಿಸಿ ಲೆಕ್ಕ ಪರಿಶೀಲಿಸುತ್ತದೆ.", "ಒಬ್ಬ ವ್ಯಕ್ತಿ ಓದಿ ಮುದ್ರೆ ಹಾಕುತ್ತಾರೆ. ಯಾವುದೂ ತಾನಾಗಿ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ."],
    statement: "ಅಂಗಡಿ ಮಾಲೀಕರು GSTR-2B, ನಿಯಮ 37 ಅಥವಾ ಸೆಕ್ಷನ್ 194C ಅರ್ಥಮಾಡಿಕೊಳ್ಳದೆಯೂ ನಿಯಮ ಪಾಲಿಸುವಂತಿರಬೇಕು.", riseTitle: "ಎಂಬತ್ತು ಗ್ರಾಹಕರು. ಒಂದು ಸಾಲು.",
    riseBody: "CA ಪ್ರತಿ ಗ್ರಾಹಕರನ್ನು ಕೊನೆಯ ದಿನಾಂಕ ಮತ್ತು ದೋಷಗಳ ಕ್ರಮದಲ್ಲಿ ನೋಡುತ್ತಾರೆ, ಮನುಷ್ಯ ಬೇಕಾದದ್ದನ್ನು ಮಾತ್ರ ತೆರೆಯುತ್ತಾರೆ.", sandbox: "ಉದಾಹರಣೆ ಪ್ರಾಕ್ಟೀಸ್. ಅಂಕಿಗಳು ಉದಾಹರಣೆಗೆ ಮಾತ್ರ.",
    kpi: ["ಗ್ರಾಹಕರು", "ಸಲ್ಲಿಕೆಗೆ ಸಿದ್ಧ", "ದೋಷಗಳಿರುವವು", "ಒಟ್ಟು ದೋಷಗಳು"], due: "ಕೊನೆಯ ದಿನಾಂಕ", agentsTitle: "Kosh ನಿಮಗಾಗಿ ಏನು ಮಾಡುತ್ತದೆ",
    agents: [
      { title: "ಬಿಲ್ ಓದುವುದು", body: "WhatsApp ನಲ್ಲಿ ಬಿಲ್‌ನ ಫೋಟೋ ಕಳುಹಿಸಿ ಅಥವಾ PDF ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. Kosh ಅದನ್ನು ಓದಿ, GSTIN ಪರಿಶೀಲಿಸಿ, ಖಚಿತವಿಲ್ಲದ್ದನ್ನು ಗುರುತಿಸುತ್ತದೆ. ಪೈಲಟ್ ಅವಧಿಯಲ್ಲಿ WhatsApp, Meta ಪರೀಕ್ಷಾ ಸಂಖ್ಯೆಯಲ್ಲಿ (+1 555 635 6331) ನಡೆಯುತ್ತದೆ; Kosh ನಲ್ಲಿ ನೋಂದಾಯಿಸಿದ ಫೋನ್‌ಗಳಿಂದ ಮಾತ್ರ ಬಿಲ್ ಸ್ವೀಕರಿಸುತ್ತದೆ." },
      { title: "ಲೆಕ್ಕ ಪರಿಶೀಲಿಸುವುದು", body: "GST, TDS ಮತ್ತು ಇ-ವೇ ಬಿಲ್ ಮಾನ್ಯತೆಯನ್ನು ನಿಶ್ಚಿತ ತೆರಿಗೆ ನಿಯಮಗಳಿಂದ ಲೆಕ್ಕ ಮಾಡಲಾಗುತ್ತದೆ. AI ಎಂದಿಗೂ ಲೆಕ್ಕ ಮಾಡುವುದಿಲ್ಲ." },
      { title: "ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುವುದು", body: "Kosh ಬಿಲ್‌ಗಳನ್ನು GSTR-2B ಜೊತೆ ಹೊಂದಿಸಿ, ಕಾಣೆಯಾದ ದಾಖಲೆಗಳಿಗೆ ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುತ್ತದೆ: ಪ್ರತಿ ಬಿಲ್‌ಗೆ ಗರಿಷ್ಠ ಮೂರು ಬಾರಿ, 48 ಗಂಟೆಗಳ ಅಂತರದಲ್ಲಿ." },
      { title: "ಮಾಲೀಕರ ಭಾಷೆಯಲ್ಲಿ ವಿವರಿಸುವುದು", body: "ಮಾಲೀಕರಿಗೆ ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಸರಳ ಸಾರಾಂಶ ಸಿಗುತ್ತದೆ, Kosh ಲೆಕ್ಕ ಮಾಡಿದ ಅಂಕಿಗಳಿಂದ ಮಾತ್ರ." },
      { title: "ಮನುಷ್ಯರ ಅನುಮತಿಗಾಗಿ ನಿಲ್ಲುವುದು", body: "ಎಲ್ಲವೂ ಕರಡಾಗಿ ಕಾಯುತ್ತದೆ. ಒಬ್ಬ ವ್ಯಕ್ತಿ ಒಮ್ಮೆ ಬಳಸುವ OTP ಯಿಂದ ಒಪ್ಪುವವರೆಗೆ ಏನೂ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ." },
    ], flowTitle: "ಎಂಟು ಹಂತಗಳು. ನೀವು ಎರಡನ್ನು ಮಾಡುತ್ತೀರಿ.",
    steps: ["ಬಿಲ್‌ಗಳು ಬರುತ್ತವೆ", "ಬಿಲ್ ಓದುವುದು", "GSTR-2B ಜೊತೆ ಹೊಂದಾಣಿಕೆ", "ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸುವುದು", "ಉಳಿದ ಪರಿಶೀಲನೆ", "ಸರಳವಾಗಿ ವಿವರಿಸುವುದು", "ಮನುಷ್ಯ ಒಪ್ಪುತ್ತಾರೆ", "ಉಳಿಸುತ್ತದೆ, ಎಂದಿಗೂ ಸಲ್ಲಿಸುವುದಿಲ್ಲ"], proofTitle: "ನಿಮ್ಮ ಗ್ರಾಹಕರ ಲೆಕ್ಕಪತ್ರಗಳಿಗೆ ನಂಬಿಕೆಗೆ ಅರ್ಹ",
    proof: [
      { title: "ಯಾವುದೂ ತಾನಾಗಿ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ", body: "ಪ್ರತಿ ರಿಟರ್ನ್, Tally ಎಂಟ್ರಿ ಮತ್ತು ಪೂರೈಕೆದಾರ ಸಂದೇಶ ಒಬ್ಬ ವ್ಯಕ್ತಿಗಾಗಿ ಕಾಯುತ್ತದೆ. ಸಲ್ಲಿಸಲು ತೆರಿಗೆದಾರರ ಸ್ವಂತ OTP ಬೇಕು." },
      { title: "ಗ್ರಾಹಕರ ವಿವರಗಳು ಮರೆಯಾಗಿರುತ್ತವೆ", body: "ಯಾವುದೇ AI ಸೇವೆ ಬಿಲ್ ನೋಡುವ ಮೊದಲು ಗ್ರಾಹಕರ ಹೆಸರು ಮತ್ತು GSTIN ಮರೆಮಾಡಲಾಗುತ್ತದೆ." },
      { title: "ಪ್ರತಿ ಕ್ರಿಯೆ ದಾಖಲಾಗುತ್ತದೆ", body: "ತಿದ್ದುಪಡಿ ಪತ್ತೆಹಚ್ಚುವ ಆಡಿಟ್ ದಾಖಲೆ ಯಾರು ಏನನ್ನು ಯಾವಾಗ ಒಪ್ಪಿದರು ಎಂದು ತೋರಿಸುತ್ತದೆ." },
      { title: "ಪ್ರತಿ ಪ್ರಾಕ್ಟೀಸ್‌ಗೆ ತನ್ನ ಗ್ರಾಹಕರು ಮಾತ್ರ", body: "ಗ್ರಾಹಕರ ಡೇಟಾವನ್ನು ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಇಡಲಾಗುತ್ತದೆ. ಮಾಲೀಕರು ಲಿಂಕ್ ಒಪ್ಪಿದ ನಂತರವೇ CA ಆ ವ್ಯವಹಾರವನ್ನು ನೋಡಬಹುದು." },
    ],
    closeTitle: "ಕೆಲಸ ಮುಗಿದು ಬರುತ್ತದೆ.", closeBody: "ವ್ಯವಹಾರ ಮಾಲೀಕರಿಗೆ ಉಚಿತ. CA ಗಳು ಐದು ಗ್ರಾಹಕರವರೆಗೆ ಶುಲ್ಕವಿಲ್ಲದೆ ಆರಂಭಿಸಬಹುದು.",
    menu: "ಮೆನು", pause: "ಚಿತ್ರ ನಿಲ್ಲಿಸಿ", play: "ಚಿತ್ರ ಪ್ಲೇ ಮಾಡಿ",
    foot: "Kosh AI GST ಕೆಲಸವನ್ನು ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧಪಡಿಸುತ್ತದೆ. ನಿಮ್ಮ ಒಪ್ಪಿಗೆಯಿಲ್ಲದೆ ಏನೂ ಸಲ್ಲಿಕೆ ಅಥವಾ ರವಾನೆಯಾಗುವುದಿಲ್ಲ. ಇದು ತೆರಿಗೆ ಅಥವಾ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.",
  },
} as const satisfies Record<LandLang, LandingText>;
