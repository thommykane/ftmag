import { prisma } from "@/lib/prisma";
import { monthKey } from "@/lib/accounting/money";

export async function refreshSubscriptions() {
  const spends = await prisma.accountingTransaction.findMany({
    where: { amountCents: { lt: 0 } },
    select: { id: true, payee: true, amountCents: true, postedAt: true, category: true, isSubscription: true },
    orderBy: { postedAt: "asc" },
  });

  const groups = new Map<string, typeof spends>();
  for (const t of spends) {
    const key = (t.payee || "").trim().toLowerCase();
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const mark = new Set<string>();
  for (const list of Array.from(groups.values())) {
    if (list.length < 2) continue;
    const amounts = list.map((t) => Math.abs(t.amountCents));
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const similar = amounts.every((a) => Math.abs(a - avg) / Math.max(avg, 1) <= 0.18);
    if (!similar) continue;
    let monthly = 0;
    for (let i = 1; i < list.length; i++) {
      const days = (list[i].postedAt.getTime() - list[i - 1].postedAt.getTime()) / 86400000;
      if (days >= 20 && days <= 40) monthly++;
    }
    if (monthly >= 1) {
      for (const t of list) mark.add(t.id);
    }
  }

  if (mark.size) {
    await prisma.accountingTransaction.updateMany({
      where: { id: { in: Array.from(mark) } },
      data: { isSubscription: true },
    });
    await prisma.accountingTransaction.updateMany({
      where: { id: { in: Array.from(mark) }, category: { in: ["uncategorized", "other"] } },
      data: { category: "subscriptions" },
    });
  }
}

export async function getOverview() {
  const txns = await prisma.accountingTransaction.findMany({
    select: { amountCents: true, category: true, postedAt: true, isSubscription: true },
  });
  const statements = await prisma.accountingStatement.findMany({
    orderBy: { uploadedAt: "desc" },
    take: 8,
  });

  let income = 0;
  let spent = 0;
  const byCat = new Map<string, number>();
  const byMonth = new Map<string, { income: number; spent: number }>();

  for (const t of txns) {
    if (t.amountCents > 0) income += t.amountCents;
    else spent += Math.abs(t.amountCents);
    if (t.amountCents < 0) {
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + Math.abs(t.amountCents));
    }
    const key = monthKey(t.postedAt);
    const row = byMonth.get(key) ?? { income: 0, spent: 0 };
    if (t.amountCents > 0) row.income += t.amountCents;
    else row.spent += Math.abs(t.amountCents);
    byMonth.set(key, row);
  }

  const months = Array.from(byMonth.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const categories = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]);

  return {
    count: txns.length,
    income,
    spent,
    net: income - spent,
    categories,
    months,
    statements,
    subscriptionCount: txns.filter((t) => t.isSubscription).length,
  };
}
