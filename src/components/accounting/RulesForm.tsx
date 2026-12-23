"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ACCOUNTING_CATEGORIES } from "@/lib/accounting/categories";

export function RulesForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);
    const res = await fetch("/api/admin/accounting/rules", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pattern: data.get("pattern"),
        category: data.get("category"),
        payee: data.get("payee"),
      }),
    });
    if (!res.ok) {
      setError("Could not save rule");
      return;
    }
    form.reset();
    router.refresh();
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="grid gap-3 rounded border border-neutral-200 p-4 md:grid-cols-4">
      <input name="pattern" required placeholder="Text in the description" className="rounded border border-neutral-300 px-3 py-2 text-sm" />
      <input name="payee" placeholder="Payee name" className="rounded border border-neutral-300 px-3 py-2 text-sm" />
      <select name="category" className="rounded border border-neutral-300 px-3 py-2 text-sm">
        {ACCOUNTING_CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.label}
          </option>
        ))}
      </select>
      <button type="submit" className="rounded bg-black px-3 py-2 text-sm text-white">
        Add rule
      </button>
      {error ? <p className="text-sm text-red-700 md:col-span-4">{error}</p> : null}
    </form>
  );
}

export function DeleteRuleButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-xs underline"
      onClick={() => {
        void fetch(`/api/admin/accounting/rules?id=${id}`, { method: "DELETE", credentials: "same-origin" }).then(() => router.refresh());
      }}
    >
      Remove
    </button>
  );
}
