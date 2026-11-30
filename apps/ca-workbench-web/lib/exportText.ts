import type { Lang } from "./ownerText";

const en = {
  print: "Print or save as PDF",
  workspace: "Kosh AI · CA Workbench",
  footer: "Prepared by Kosh AI. Not tax advice. Verify with your CA.",
};

export const EXPORT_TEXT = {
  en,
  hi: {
    print: "प्रिंट करें या PDF के रूप में सहेजें",
    workspace: "Kosh AI · सीए कार्यक्षेत्र",
    footer: "Kosh AI ने तैयार किया। यह कर सलाह नहीं है। अपने सीए से पुष्टि करें।",
  },
  kn: {
    print: "ಮುದ್ರಿಸಿ ಅಥವಾ PDF ಆಗಿ ಉಳಿಸಿ",
    workspace: "Kosh AI · ಸಿಎ ಕಾರ್ಯಸ್ಥಳ",
    footer: "Kosh AI ಸಿದ್ಧಪಡಿಸಿದೆ. ಇದು ತೆರಿಗೆ ಸಲಹೆಯಲ್ಲ. ನಿಮ್ಮ ಸಿಎ ಜೊತೆ ಪರಿಶೀಲಿಸಿ.",
  },
} satisfies Record<Lang, typeof en>;
