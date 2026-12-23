import { ChannelPeople } from "@/components/accounting/ChannelPeople";
import { prisma } from "@/lib/prisma";

export default async function AccountingPaypalPage() {
  const rows = await prisma.accountingTransaction.findMany({
    where: { channel: "paypal" },
    select: { payee: true, amountCents: true },
  });
  return <ChannelPeople title="PayPal" blurb="PayPal payments grouped by name." rows={rows} />;
}
