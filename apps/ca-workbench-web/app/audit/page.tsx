import type { Metadata } from "next";
import { AUDIT_TEXT } from "../../lib/auditText";
import { AuditTrail } from "./AuditTrail";

export const metadata: Metadata = { title: AUDIT_TEXT.en.title };

export default function AuditPage() {
  return <AuditTrail />;
}
