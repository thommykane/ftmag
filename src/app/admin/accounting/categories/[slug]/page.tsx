import { notFound } from "next/navigation";
import { TxnTable } from "@/components/accounting/TxnTable";
import { CATEGORY_BY_SLUG } from "@/lib/accounting/categories";
import { formatUsd } from "@/lib/accounting/money";
import { prisma } from "@/lib/prisma";

export default async function AccountingCategoryDetailPage({ params }: { params: { slug: string } }) {
  const cat = CATEGORY_BY_SLUG[params.slug];
  if (!cat) notFound();

  const rows = await prisma.accountingTransaction.findMany({
    where: { category: params.slug },
    orderBy: { postedAt: "desc" },
  });
  const total = rows.reduce((s, r) => s + r.amountCents, 0);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">{cat.label}</h2>
        <p className="mt-1 text-sm text-neutral-600">
          {rows.length} transactions · {formatUsd(total)}
        </p>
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
