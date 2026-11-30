import type { Metadata } from "next";
import { VENDOR_TEXT } from "../../lib/vendorText";
import { VendorScorecard } from "./VendorScorecard";

export const metadata: Metadata = { title: VENDOR_TEXT.en.title };

export default function VendorsPage() {
  return <VendorScorecard />;
}
