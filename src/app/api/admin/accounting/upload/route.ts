import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { accountingApiDenied } from "@/lib/accounting/guard";
import { classifyTransaction, fingerprintOf } from "@/lib/accounting/categorize";
import { parseStatementFile } from "@/lib/accounting/parseStatement";
import { refreshSubscriptions } from "@/lib/accounting/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const denied = await accountingApiDenied();
  if (denied) return denied;

  const form = await request.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  const accountLabel = String(form.get("accountLabel") ?? "").trim();
  if (!files.length) {
    return NextResponse.json({ error: "Choose at least one statement file." }, { status: 400 });
  }

  const rules = await prisma.accountingRule.findMany({ orderBy: { createdAt: "asc" } });
  const results: { filename: string; imported: number; skipped: number; parsed: number; error?: string }[] = [];

  for (const file of files) {
    try {
      const buf = Buffer.from(await file.arrayBuffer());
      const parsed = await parseStatementFile(file.name, buf);
      if (!parsed.length) {
        results.push({ filename: file.name, imported: 0, skipped: 0, parsed: 0, error: "No transactions found in this file. If it is a scanned PDF image, the bank text could not be read." });
        continue;
      }

      const dates = parsed.map((p) => p.postedAt.getTime());
      const statement = await prisma.accountingStatement.create({
        data: {
          filename: file.name,
          accountLabel,
          periodStart: new Date(Math.min(...dates)),
          periodEnd: new Date(Math.max(...dates)),
          transactionCount: 0,
        },
      });

      let imported = 0;
      let skipped = 0;
      for (const row of parsed) {
        const fingerprint = fingerprintOf(row.postedAt, row.amountCents, row.description);
        const exists = await prisma.accountingTransaction.findUnique({ where: { fingerprint } });
        if (exists) {
          skipped++;
          continue;
        }
        const cls = classifyTransaction(`${row.description} ${row.memo}`.trim(), row.amountCents, rules);
        await prisma.accountingTransaction.create({
          data: {
            statementId: statement.id,
            postedAt: row.postedAt,
            description: row.description,
            amountCents: row.amountCents,
            category: cls.category,
            channel: cls.channel,
            payee: cls.payee,
            memo: row.memo,
            isSubscription: cls.isSubscription,
            fingerprint,
          },
        });
        imported++;
      }

      await prisma.accountingStatement.update({
        where: { id: statement.id },
        data: { transactionCount: imported },
      });
      results.push({ filename: file.name, imported, skipped, parsed: parsed.length });
    } catch (e) {
      results.push({
        filename: file.name,
        imported: 0,
        skipped: 0,
        parsed: 0,
        error: e instanceof Error ? e.message : "Could not read this file.",
      });
    }
  }

  await refreshSubscriptions();
  return NextResponse.json({ results });
}
