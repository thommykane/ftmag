import { DeleteRuleButton, RulesForm } from "@/components/accounting/RulesForm";
import { categoryLabel } from "@/lib/accounting/categories";
import { prisma } from "@/lib/prisma";

export default async function AccountingRulesPage() {
  const rules = await prisma.accountingRule.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Rules</h2>
        <p className="mt-1 text-sm text-neutral-600">If a statement line contains this text, it goes to that category.</p>
      </header>
      <RulesForm />
      {rules.length === 0 ? (
        <p className="text-sm text-neutral-500">No custom rules yet. Recategorizing a transaction also saves one.</p>
      ) : (
        <ul className="divide-y divide-neutral-100 rounded border border-neutral-200">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <span>
                “{r.pattern}” → {categoryLabel(r.category)}
                {r.payee ? ` · ${r.payee}` : ""}
              </span>
              <DeleteRuleButton id={r.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
