import type { Metadata } from "next";
import { FirmClientsHome } from "../../components/FirmClients";
export const metadata: Metadata = { title: { absolute: "Clients · Kosh AI" } };
export default function ClientsPage() { return <FirmClientsHome />; }
