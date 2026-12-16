import type { Metadata } from "next";
import { MonthHome } from "../../components/home/MonthHome";
import { clients } from "../../lib/mock";
export const metadata: Metadata = { title: { absolute: "Clients · Kosh AI" } };
export default function ClientsPage() { return <MonthHome initialClients={clients} />; }
