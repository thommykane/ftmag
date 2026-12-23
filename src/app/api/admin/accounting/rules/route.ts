import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { accountingApiDenied } from "@/lib/accounting/guard";
import { CATEGORY_BY_SLUG } from "@/lib/accounting/categories";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await accountingApiDenied();
  if (denied) return denied;
  const body = (await request.json()) as { pattern?: string; category?: string; payee?: string };
  const pattern = String(body.pattern ?? "").trim();
  const category = String(body.category ?? "").trim();
  if (!pattern || !CATEGORY_BY_SLUG[category]) {
    return NextResponse.json({ error: "Pattern and category are required." }, { status: 400 });
  }
  const row = await prisma.accountingRule.create({
    data: { pattern, category, payee: String(body.payee ?? "").trim() },
  });
  return NextResponse.json({ row });
}

export async function DELETE(request: Request) {
  const denied = await accountingApiDenied();
  if (denied) return denied;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await prisma.accountingRule.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
