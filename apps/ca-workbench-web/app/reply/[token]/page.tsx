import type { Metadata } from "next";
import { SupplierReply } from "./SupplierReply";
import "./reply.css";

export const metadata: Metadata = { title: "Reply about an invoice", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ReplyPage() {
  return <SupplierReply />;
}
