import Link from "next/link";
import { categoryLabel } from "@/lib/accounting/categories";
import { formatUsd, monthLabel } from "@/lib/accounting/money";
import { getOverview } from "@/lib/accounting/queries";

export default async function AccountingOverviewPage() {
  const data = await getOverview();
  const latest = data.months.at(-1);

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Overview</h2>
        <p className="mt-1 text-sm text-neutral-600">Income, spending, and the buckets the statements fall into.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Money in", formatUsd(data.income)],
          ["Money out", formatUsd(-data.spent)],
          ["Net", formatUsd(data.net)],
          ["Transactions", String(data.count)],
        ].map(([label, value]) => (
          <div key={label} className="rounded border border-neutral-200 p-4">
            <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {latest ? (
        <p className="text-sm text-neutral-600">
          Latest month on file: {monthLabel(latest[0])} — in {formatUsd(latest[1].income)}, out {formatUsd(-latest[1].spent)}.
        </p>
      ) : (
        <p className="text-sm text-neutral-600">
          Upload a bank statement to start.{" "}
          <Link href="/admin/accounting/upload" className="underline">
            Go to upload
          </Link>
        </p>
      )}

      <section>
        <h3 className="mb-3 text-lg font-semibold">Spending by category</h3>
        {data.categories.length === 0 ? (
          <p className="text-sm text-neutral-500">Nothing categorized yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200">
            {data.categories.map(([slug, cents]) => (
              <li key={slug} className="flex items-center justify-between px-4 py-2 text-sm">
                <Link href={`/admin/accounting/categories/${slug}`} className="underline">
                  {categoryLabel(slug)}
                </Link>
                <span className="tabular-nums">{formatUsd(-cents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
