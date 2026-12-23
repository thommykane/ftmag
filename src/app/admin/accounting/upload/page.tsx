import { DeleteStatementButton } from "@/components/accounting/DeleteStatementButton";
import { UploadForm } from "@/components/accounting/UploadForm";
import { prisma } from "@/lib/prisma";

export default async function AccountingUploadPage() {
  const statements = await prisma.accountingStatement.findMany({ orderBy: { uploadedAt: "desc" } });

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Bulk upload</h2>
        <p className="mt-1 text-sm text-neutral-600">Drop a whole folder of statements. Each file is read on its own, and duplicate lines are skipped.</p>
      </header>
      <UploadForm />
      <section>
        <h3 className="mb-3 text-lg font-semibold">Uploaded files</h3>
        {statements.length === 0 ? (
          <p className="text-sm text-neutral-500">No statements yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200">
            {statements.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{s.filename}</p>
                  <p className="text-xs text-neutral-500">
                    {s.accountLabel || "Account"} · {s.transactionCount} imported · {s.uploadedAt.toISOString().slice(0, 10)}
                  </p>
                </div>
                <DeleteStatementButton id={s.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
