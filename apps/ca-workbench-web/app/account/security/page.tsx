import type { Metadata } from "next";
import { AUTH } from "../../../lib/authText";
import { SecuritySettings } from "./SecuritySettings";
import "../../compliance/compliance.css";
import "./security.css";

export const metadata: Metadata = { title: AUTH.en.secTitle };

export default function SecurityPage() {
  return <SecuritySettings />;
}
