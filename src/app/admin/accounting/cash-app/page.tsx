import { ChannelPeople } from "@/components/accounting/ChannelPeople";
import { prisma } from "@/lib/prisma";

export default async function AccountingCashAppPage() {
  const rows = await prisma.accountingTransaction.findMany({
    where: { channel: "cash-app" },
    select: { payee: true, amountCents: true },
  });
  return <ChannelPeople title="Cash App" blurb="Cash App payments grouped by name." rows={rows} />;
}
