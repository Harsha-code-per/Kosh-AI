import type { Metadata } from "next";
import { ApprovalViews } from "../../../components/tally/ApprovalViews";

export const metadata: Metadata = { title: "Tally approvals" };

export default function Page() { return <ApprovalViews />; }
