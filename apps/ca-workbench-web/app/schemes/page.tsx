import type { Metadata } from "next";
import { SCHEMES } from "../../lib/schemesText";
import { SchemeFinder } from "./SchemeFinder";
import "../compliance/compliance.css";
import "./schemes.css";

export const metadata: Metadata = { title: SCHEMES.en.heading };

export default function SchemesPage() {
  return <SchemeFinder />;
}
