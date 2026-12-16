import { notFound } from "next/navigation";
import { clients } from "../../../../lib/mock";
import { EwayBill } from "../../../ewb/EwayBill";

export default async function ClientEwayBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = clients.find(item => item.id === id);
  if (!client) notFound();
  return <EwayBill key={id} client={client} />;
}
