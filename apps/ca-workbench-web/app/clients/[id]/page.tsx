import { clients } from "../../../lib/mock";
import { FirmClientRecord } from "../../../components/FirmClients";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: clients.find(client => client.id === id)?.businessName ?? "Client" };
}
export function generateStaticParams() { return clients.map(({ id }) => ({ id })); }
export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FirmClientRecord key={id} id={id} />;
}
