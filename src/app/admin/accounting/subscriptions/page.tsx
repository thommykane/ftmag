import { formatUsd } from "@/lib/accounting/money";
import { prisma } from "@/lib/prisma";

export default async function AccountingSubscriptionsPage() {
  const rows = await prisma.accountingTransaction.findMany({
    where: { OR: [{ isSubscription: true }, { category: "subscriptions" }], amountCents: { lt: 0 } },
    orderBy: { postedAt: "desc" },
  });

  const groups = new Map<string, { payee: string; count: number; total: number; last: Date; lastAmount: number }>();
  for (const r of rows) {
    const key = (r.payee || r.description).trim() || "Unknown";
    const g = groups.get(key) ?? { payee: key, count: 0, total: 0, last: r.postedAt, lastAmount: r.amountCents };
    g.count++;
    g.total += r.amountCents;
    if (r.postedAt > g.last) {
      g.last = r.postedAt;
      g.lastAmount = r.amountCents;
    }
    groups.set(key, g);
  }
  const list = Array.from(groups.values()).sort((a, b) => a.total - b.total);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Subscriptions</h2>
        <p className="mt-1 text-sm text-neutral-600">Repeating charges, and who is taking them.</p>
      </header>
      {list.length === 0 ? (
        <p className="text-sm text-neutral-500">No repeating charges found yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <th className="py-2 font-medium">Who</th>
              <th className="py-2 font-medium">Charges</th>
              <th className="py-2 font-medium">Last charge</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {list.map((g) => (
              <tr key={g.payee} className="border-b border-neutral-100">
                <td className="py-2">{g.payee}</td>
                <td className="py-2">{g.count}</td>
                <td className="py-2">
                  {g.last.toISOString().slice(0, 10)} · {formatUsd(g.lastAmount)}
                </td>
                <td className="py-2 text-right tabular-nums">{formatUsd(g.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
