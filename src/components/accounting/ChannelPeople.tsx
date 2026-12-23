import { formatUsd } from "@/lib/accounting/money";

export function ChannelPeople({
  title,
  blurb,
  rows,
}: {
  title: string;
  blurb: string;
  rows: { payee: string; amountCents: number }[];
}) {
  const groups = new Map<string, { payee: string; count: number; sent: number; received: number }>();
  for (const r of rows) {
    const key = (r.payee || "Unknown").trim() || "Unknown";
    const g = groups.get(key) ?? { payee: key, count: 0, sent: 0, received: 0 };
    g.count++;
    if (r.amountCents < 0) g.sent += Math.abs(r.amountCents);
    else g.received += r.amountCents;
    groups.set(key, g);
  }
  const list = Array.from(groups.values()).sort((a, b) => b.sent - a.sent);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-neutral-600">{blurb}</p>
      </header>
      {list.length === 0 ? (
        <p className="text-sm text-neutral-500">No {title} activity on file yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <th className="py-2 font-medium">Name</th>
              <th className="py-2 font-medium">Payments</th>
              <th className="py-2 text-right font-medium">Sent</th>
              <th className="py-2 text-right font-medium">Received</th>
            </tr>
          </thead>
          <tbody>
            {list.map((g) => (
              <tr key={g.payee} className="border-b border-neutral-100">
                <td className="py-2">{g.payee}</td>
                <td className="py-2">{g.count}</td>
                <td className="py-2 text-right tabular-nums">{formatUsd(-g.sent)}</td>
                <td className="py-2 text-right tabular-nums">{formatUsd(g.received)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
