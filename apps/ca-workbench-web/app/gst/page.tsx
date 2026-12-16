import type { Metadata } from "next";
import { GST } from "../../lib/gstText";
import { GstTracker } from "./GstTracker";
import "../compliance/compliance.css";
import "./gst.css";

export const metadata: Metadata = { title: GST.heading[0] };

export default function GstPage() {
  return <GstTracker />;
}
