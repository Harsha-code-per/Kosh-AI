import type { Metadata } from "next";
import { WORKBENCH } from "../../lib/workbenchText";
import { EwayBill } from "./EwayBill";

export const metadata: Metadata = { title: WORKBENCH.en.ewb };

export default function EwayBillPage() {
  return <EwayBill />;
}
