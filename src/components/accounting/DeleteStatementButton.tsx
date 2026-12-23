"use client";

import { useRouter } from "next/navigation";

export function DeleteStatementButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-xs underline"
      onClick={() => {
        if (!confirm("Remove this statement and its imported transactions?")) return;
        void fetch(`/api/admin/accounting/statements/${id}`, { method: "DELETE", credentials: "same-origin" }).then(() =>
          router.refresh(),
        );
      }}
    >
      Remove
    </button>
  );
}
