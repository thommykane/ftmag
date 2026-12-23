import Link from "next/link";
import { ACCOUNTING_CATEGORIES } from "@/lib/accounting/categories";
import { formatUsd } from "@/lib/accounting/money";
import { prisma } from "@/lib/prisma";

export default async function AccountingCategoriesPage() {
  const rows = await prisma.accountingTransaction.groupBy({
    by: ["category"],
    _sum: { amountCents: true },
    _count: { _all: true },
  });
  const map = new Map(rows.map((r) => [r.category, r]));

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Categories</h2>
        <p className="mt-1 text-sm text-neutral-600">Every bucket, including the ones with nothing in them yet.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACCOUNTING_CATEGORIES.map((c) => {
          const row = map.get(c.slug);
          const sum = row?._sum.amountCents ?? 0;
          return (
            <Link key={c.slug} href={`/admin/accounting/categories/${c.slug}`} className="rounded border border-neutral-200 p-4 hover:border-black">
              <p className="text-sm font-medium">{c.label}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">{formatUsd(sum)}</p>
              <p className="mt-1 text-xs text-neutral-500">{row?._count._all ?? 0} transactions</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
