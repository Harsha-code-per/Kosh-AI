import type { Metadata } from "next";
import { FILING } from "../../lib/filingText";
import { FilingGuide } from "./FilingGuide";
import "./filing.css";

export const metadata: Metadata = { title: FILING.en.title };

export default function FilingPage() {
  return <FilingGuide />;
}
