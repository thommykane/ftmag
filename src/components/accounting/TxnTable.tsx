"use client";

import { useState } from "react";
import { ACCOUNTING_CATEGORIES } from "@/lib/accounting/categories";
import { formatUsd } from "@/lib/accounting/money";

export type TxnRow = {
  id: string;
  postedAt: string;
  description: string;
  amountCents: number;
  category: string;
  channel: string;
  payee: string;
};

export function TxnTable({ rows }: { rows: TxnRow[] }) {
  const [items, setItems] = useState(rows);

  async function save(id: string, category: string, payee: string) {
    const res = await fetch(`/api/admin/accounting/transactions/${id}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, payee, saveRule: true }),
    });
    if (!res.ok) return;
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, category, payee } : r)));
  }

  if (!items.length) return <p className="text-sm text-neutral-500">No transactions yet.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
            <th className="py-2 pr-3 font-medium">Date</th>
            <th className="py-2 pr-3 font-medium">Payee</th>
            <th className="py-2 pr-3 font-medium">Description</th>
            <th className="py-2 pr-3 font-medium">Category</th>
            <th className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} className="border-b border-neutral-100 align-top">
              <td className="py-2 pr-3 whitespace-nowrap">{r.postedAt.slice(0, 10)}</td>
              <td className="py-2 pr-3">
                <input
                  defaultValue={r.payee}
                  className="w-36 rounded border border-neutral-200 px-2 py-1"
                  onBlur={(e) => {
                    if (e.target.value !== r.payee) void save(r.id, r.category, e.target.value);
                  }}
                />
              </td>
              <td className="py-2 pr-3 text-neutral-700">{r.description}</td>
              <td className="py-2 pr-3">
                <select
                  value={r.category}
                  className="rounded border border-neutral-200 px-2 py-1"
                  onChange={(e) => void save(r.id, e.target.value, r.payee)}
                >
                  {ACCOUNTING_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </td>
              <td className={`py-2 text-right tabular-nums ${r.amountCents < 0 ? "text-black" : "text-emerald-700"}`}>
                {formatUsd(r.amountCents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
