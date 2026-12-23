import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { accountingApiDenied } from "@/lib/accounting/guard";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const denied = await accountingApiDenied();
  if (denied) return denied;
  await prisma.accountingTransaction.deleteMany({ where: { statementId: params.id } });
  await prisma.accountingStatement.delete({ where: { id: params.id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
