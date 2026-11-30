import type { Metadata } from "next";
import { IMPORT_TEXT } from "../../lib/importText";
import { ReconResults } from "./ReconResults";

export const metadata: Metadata = { title: IMPORT_TEXT.en.reconcileTitle };

export default function ReconcilePage() {
  return <ReconResults />;
}
