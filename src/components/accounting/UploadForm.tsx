"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Result = { filename: string; imported: number; skipped: number; parsed: number; error?: string };

export function UploadForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResults(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      const res = await fetch("/api/admin/accounting/upload", { method: "POST", body: data, credentials: "same-origin" });
      const json = (await res.json()) as { error?: string; results?: Result[] };
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setResults(json.results ?? []);
      form.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="space-y-4 rounded border border-neutral-200 p-5">
      <label className="block text-sm">
        Account label
        <input name="accountLabel" className="mt-1 w-full rounded border border-neutral-300 px-3 py-2" placeholder="Chase checking" />
      </label>
      <label className="block text-sm">
        Bank statements
        <input
          name="files"
          type="file"
          multiple
          required
          accept=".csv,.ofx,.qfx,.qbo,.pdf,.txt"
          className="mt-1 block w-full text-sm"
        />
      </label>
      <p className="text-xs text-neutral-500">CSV and OFX/QFX work best. PDF is read when the text can be extracted.</p>
      <button type="submit" disabled={busy} className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
        {busy ? "Reading statements…" : "Upload and categorize"}
      </button>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {results ? (
        <ul className="space-y-1 text-sm">
          {results.map((r) => (
            <li key={r.filename}>
              {r.filename}: {r.error ? r.error : `${r.imported} imported, ${r.skipped} already on file`}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
