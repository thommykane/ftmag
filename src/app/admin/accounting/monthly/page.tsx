import { formatUsd, monthKey, monthLabel } from "@/lib/accounting/money";
import { prisma } from "@/lib/prisma";

export default async function AccountingMonthlyPage() {
  const rows = await prisma.accountingTransaction.findMany({
    select: { postedAt: true, amountCents: true },
    orderBy: { postedAt: "asc" },
  });
  const months = new Map<string, { income: number; spent: number }>();
  for (const r of rows) {
    const key = monthKey(r.postedAt);
    const m = months.get(key) ?? { income: 0, spent: 0 };
    if (r.amountCents > 0) m.income += r.amountCents;
    else m.spent += Math.abs(r.amountCents);
    months.set(key, m);
  }
  const list = Array.from(months.entries());

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Month to month</h2>
        <p className="mt-1 text-sm text-neutral-600">What came in and what went out, by month.</p>
      </header>
      {list.length === 0 ? (
        <p className="text-sm text-neutral-500">Upload statements to see the monthly picture.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <th className="py-2 font-medium">Month</th>
              <th className="py-2 text-right font-medium">Made</th>
              <th className="py-2 text-right font-medium">Spent</th>
              <th className="py-2 text-right font-medium">Net</th>
            </tr>
          </thead>
          <tbody>
            {list.map(([key, m]) => (
              <tr key={key} className="border-b border-neutral-100">
                <td className="py-2">{monthLabel(key)}</td>
                <td className="py-2 text-right tabular-nums">{formatUsd(m.income)}</td>
                <td className="py-2 text-right tabular-nums">{formatUsd(-m.spent)}</td>
                <td className="py-2 text-right tabular-nums">{formatUsd(m.income - m.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
