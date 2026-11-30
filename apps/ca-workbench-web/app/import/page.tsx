import type { Metadata } from "next";
import { IMPORT_TEXT } from "../../lib/importText";
import { ImportWorkspace } from "./ImportWorkspace";

export const metadata: Metadata = { title: IMPORT_TEXT.en.importTitle };

export default function ImportPage() {
  return <ImportWorkspace />;
}
