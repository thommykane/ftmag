import { TxnTable } from "@/components/accounting/TxnTable";
import { prisma } from "@/lib/prisma";

export default async function AccountingTransactionsPage() {
  const rows = await prisma.accountingTransaction.findMany({
    orderBy: { postedAt: "desc" },
    take: 500,
  });

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Transactions</h2>
        <p className="mt-1 text-sm text-neutral-600">Change a category or payee. The same text will be remembered as a rule.</p>
      </header>
      <TxnTable
        rows={rows.map((r) => ({
          id: r.id,
          postedAt: r.postedAt.toISOString(),
          description: r.description,
          amountCents: r.amountCents,
          category: r.category,
          channel: r.channel,
          payee: r.payee,
        }))}
      />
    </div>
  );
}
