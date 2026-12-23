import { ChannelPeople } from "@/components/accounting/ChannelPeople";
import { prisma } from "@/lib/prisma";

export default async function AccountingZellePage() {
  const rows = await prisma.accountingTransaction.findMany({
    where: { channel: "zelle" },
    select: { payee: true, amountCents: true },
  });
  return <ChannelPeople title="Zelle" blurb="Each person you sent money to, and the total." rows={rows} />;
}
