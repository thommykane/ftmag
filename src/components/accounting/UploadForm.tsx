"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Result = { filename: string; imported: number; skipped: number; parsed: number; error?: string };
type Queued = { id: string; file: File; status: "ready" | "uploading" | "done" | "error"; result?: Result };

const ACCEPT = ".csv,.ofx,.qfx,.qbo,.pdf,.txt";
const ALLOWED = /\.(csv|ofx|qfx|qbo|pdf|txt)$/i;

function fileKey(file: File) {
  return `${file.name}|${file.size}|${file.lastModified}`;
}

export function UploadForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [accountLabel, setAccountLabel] = useState("");
  const [queue, setQueue] = useState<Queued[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  const totals = useMemo(() => {
    const done = queue.filter((q) => q.status === "done" || q.status === "error");
    return {
      files: queue.length,
      imported: done.reduce((s, q) => s + (q.result?.imported ?? 0), 0),
      skipped: done.reduce((s, q) => s + (q.result?.skipped ?? 0), 0),
      failed: queue.filter((q) => q.status === "error").length,
    };
  }, [queue]);

  function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list).filter((f) => ALLOWED.test(f.name));
    if (!incoming.length) {
      setError("No statement files found. Use CSV, OFX, QFX, QBO, PDF, or TXT.");
      return;
    }
    setError("");
    setQueue((prev) => {
      const seen = new Set(prev.map((q) => q.id));
      const next = [...prev];
      for (const file of incoming) {
        const id = fileKey(file);
        if (seen.has(id)) continue;
        seen.add(id);
        next.push({ id, file, status: "ready" });
      }
      return next;
    });
  }

  async function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const items = e.dataTransfer.items;
    const files: File[] = [];

    async function walk(entry: FileSystemEntry | null) {
      if (!entry) return;
      if (entry.isFile) {
        const file = await new Promise<File | null>((resolve) => {
          (entry as FileSystemFileEntry).file(resolve, () => resolve(null));
        });
        if (file) files.push(file);
        return;
      }
      if (entry.isDirectory) {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const readBatch = (): Promise<FileSystemEntry[]> =>
          new Promise((resolve) => reader.readEntries(resolve, () => resolve([])));
        let batch = await readBatch();
        while (batch.length) {
          for (const child of batch) await walk(child);
          batch = await readBatch();
        }
      }
    }

    if (items?.length) {
      for (const item of Array.from(items)) {
        const entry = item.webkitGetAsEntry?.() ?? null;
        if (entry) await walk(entry);
        else if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
    } else {
      files.push(...Array.from(e.dataTransfer.files));
    }
    addFiles(files);
  }

  async function uploadAll() {
    const pending = queue.filter((q) => q.status === "ready" || q.status === "error");
    if (!pending.length) {
      setError("Add statement files first.");
      return;
    }
    setBusy(true);
    setError("");

    for (const item of pending) {
      setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, status: "uploading" } : q)));
      try {
        const data = new FormData();
        data.set("accountLabel", accountLabel);
        data.append("files", item.file);
        const res = await fetch("/api/admin/accounting/upload", {
          method: "POST",
          body: data,
          credentials: "same-origin",
        });
        const json = (await res.json()) as { error?: string; results?: Result[] };
        if (!res.ok) throw new Error(json.error || "Upload failed");
        const result = json.results?.[0];
        const failed = Boolean(result?.error);
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: failed ? "error" : "done", result } : q,
          ),
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: "error",
                  result: {
                    filename: item.file.name,
                    imported: 0,
                    skipped: 0,
                    parsed: 0,
                    error: err instanceof Error ? err.message : "Upload failed",
                  },
                }
              : q,
          ),
        );
      }
    }

    setBusy(false);
    router.refresh();
  }

  return (
    <div className="space-y-4 rounded border border-neutral-200 p-5">
      <label className="block text-sm">
        Account label
        <input
          value={accountLabel}
          onChange={(e) => setAccountLabel(e.target.value)}
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          placeholder="Chase checking"
        />
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => void onDrop(e)}
        className={`rounded border border-dashed px-4 py-10 text-center ${dragOver ? "border-black bg-neutral-50" : "border-neutral-300"}`}
      >
        <p className="text-sm font-medium">Drop a folder or a stack of statements here</p>
        <p className="mt-1 text-xs text-neutral-500">PDF bank statements are converted automatically. CSV and OFX also work. Duplicates already on file are skipped.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className="rounded border border-neutral-300 px-3 py-2 text-sm" onClick={() => fileRef.current?.click()}>
            Choose files
          </button>
          <button type="button" className="rounded border border-neutral-300 px-3 py-2 text-sm" onClick={() => folderRef.current?.click()}>
            Choose folder
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={folderRef}
          type="file"
          multiple
          className="hidden"
          {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {queue.length ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <p>
              {totals.files} file{totals.files === 1 ? "" : "s"} queued
              {totals.imported || totals.skipped || totals.failed
                ? ` · ${totals.imported} imported · ${totals.skipped} already on file · ${totals.failed} failed`
                : ""}
            </p>
            <button
              type="button"
              className="text-xs underline"
              disabled={busy}
              onClick={() => setQueue([])}
            >
              Clear list
            </button>
          </div>
          <ul className="max-h-72 divide-y divide-neutral-100 overflow-auto rounded border border-neutral-200">
            {queue.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{q.file.name}</p>
                  <p className="text-xs text-neutral-500">
                    {q.status === "ready" && "Ready"}
                    {q.status === "uploading" && "Reading…"}
                    {q.status === "done" && q.result
                      ? `${q.result.imported} imported, ${q.result.skipped} already on file`
                      : null}
                    {q.status === "error" && (q.result?.error || "Failed")}
                  </p>
                </div>
                <button
                  type="button"
                  className="text-xs underline"
                  disabled={busy}
                  onClick={() => setQueue((prev) => prev.filter((item) => item.id !== q.id))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <button
        type="button"
        disabled={busy || !queue.length}
        onClick={() => void uploadAll()}
        className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {busy ? "Uploading statements…" : "Upload all and categorize"}
      </button>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
