import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { accountingApiDenied } from "@/lib/accounting/guard";
import { CATEGORY_BY_SLUG } from "@/lib/accounting/categories";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const denied = await accountingApiDenied();
  if (denied) return denied;

  const body = (await request.json()) as { category?: string; payee?: string; saveRule?: boolean };
  const category = String(body.category ?? "").trim();
  if (!CATEGORY_BY_SLUG[category]) {
    return NextResponse.json({ error: "Unknown category" }, { status: 400 });
  }

  const existing = await prisma.accountingTransaction.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const payee = body.payee != null ? String(body.payee).trim() : existing.payee;
  const updated = await prisma.accountingTransaction.update({
    where: { id: params.id },
    data: {
      category,
      payee,
      isSubscription: category === "subscriptions" ? true : existing.isSubscription,
    },
  });

  if (body.saveRule) {
    const pattern = (payee || existing.description).slice(0, 80);
    if (pattern) {
      await prisma.accountingRule.create({
        data: { pattern, category, payee, channel: existing.channel },
      });
    }
  }

  return NextResponse.json({ row: updated });
}
