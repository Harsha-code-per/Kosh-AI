import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";
import { Shell } from "../components/Shell";
import { PwaSetup } from "../components/app/InstallApp";
import "./globals.css";
import "./shell.css";
import "./print.css";

const display = Fraunces({ subsets: ["latin"], variable: "--f-display", axes: ["opsz", "SOFT"], display: "swap" });
const text = Instrument_Sans({ subsets: ["latin"], variable: "--f-text", display: "swap" });
const hi = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--f-hi", display: "swap" });
const kn = Noto_Sans_Kannada({ subsets: ["kannada"], variable: "--f-kn", display: "swap" });

export const metadata: Metadata = { title: { default: "Kosh AI", template: "%s · Kosh AI" }, appleWebApp: { capable: true, title: "Kosh AI", statusBarStyle: "default" }, description: "Kosh AI reads a small business's bills, does the GST, TDS and e-way bill arithmetic, and explains it in English, Hindi or Kannada. A person approves before anything is filed." };

export const viewport: Viewport = { themeColor: "#1D2421" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${display.variable} ${text.variable} ${hi.variable} ${kn.variable}`}>
    <Shell>{children}</Shell>
    <PwaSetup />
  </body></html>;
}
