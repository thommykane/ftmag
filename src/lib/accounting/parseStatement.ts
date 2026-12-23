import { parseMoneyToCents } from "@/lib/accounting/money";

export type ParsedTxn = {
  postedAt: Date;
  description: string;
  amountCents: number;
  memo: string;
};

function parseDate(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3]));
  const us = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (us) {
    let y = +us[3];
    if (y < 100) y += 2000;
    return new Date(Date.UTC(y, +us[1] - 1, +us[2]));
  }
  const ofx = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (ofx) return new Date(Date.UTC(+ofx[1], +ofx[2] - 1, +ofx[3]));
  return null;
}

function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === delim && !q) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function detectDelim(header: string): string {
  const counts = [
    [",", (header.match(/,/g) || []).length],
    ["\t", (header.match(/\t/g) || []).length],
    [";", (header.match(/;/g) || []).length],
  ] as const;
  return counts.slice().sort((a, b) => b[1] - a[1])[0][0];
}

function normHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findCol(headers: string[], names: string[]): number {
  const n = headers.map(normHeader);
  for (const name of names) {
    const i = n.findIndex((h) => h === name || h.includes(name));
    if (i >= 0) return i;
  }
  return -1;
}

export function parseCsv(text: string): ParsedTxn[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];

  let headerIdx = 0;
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const h = lines[i].toLowerCase();
    if (/(date|posted|transaction)/.test(h) && /(amount|debit|credit|withdrawal|deposit)/.test(h)) {
      headerIdx = i;
      break;
    }
  }

  const delim = detectDelim(lines[headerIdx]);
  const headers = splitCsvLine(lines[headerIdx], delim);
  const dateCol = findCol(headers, ["posted date", "transaction date", "trans date", "date"]);
  const descCol = findCol(headers, ["description", "payee", "memo", "name", "details", "narrative"]);
  const amountCol = findCol(headers, ["amount", "transaction amount"]);
  const debitCol = findCol(headers, ["debit", "withdrawal", "withdrawals", "money out"]);
  const creditCol = findCol(headers, ["credit", "deposit", "deposits", "money in"]);
  const memoCol = findCol(headers, ["memo", "note", "notes"]);

  if (dateCol < 0 || (amountCol < 0 && debitCol < 0 && creditCol < 0)) return [];

  const rows: ParsedTxn[] = [];
  for (const line of lines.slice(headerIdx + 1)) {
    const cols = splitCsvLine(line, delim);
    const postedAt = parseDate(cols[dateCol] || "");
    if (!postedAt) continue;
    let amountCents: number | null = null;
    if (amountCol >= 0) amountCents = parseMoneyToCents(cols[amountCol] || "");
    if (amountCents == null && (debitCol >= 0 || creditCol >= 0)) {
      const debit = debitCol >= 0 ? parseMoneyToCents(cols[debitCol] || "") : null;
      const credit = creditCol >= 0 ? parseMoneyToCents(cols[creditCol] || "") : null;
      if (debit) amountCents = -Math.abs(debit);
      else if (credit) amountCents = Math.abs(credit);
    }
    if (amountCents == null || amountCents === 0) continue;
    const description = (descCol >= 0 ? cols[descCol] : cols.filter(Boolean).join(" ")) || "Transaction";
    const memo = memoCol >= 0 && memoCol !== descCol ? cols[memoCol] || "" : "";
    rows.push({ postedAt, description: description.trim(), amountCents, memo: memo.trim() });
  }
  return rows;
}

function ofxTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}>([^<\\r\\n]+)`, "i");
  return block.match(re)?.[1]?.trim() ?? "";
}

export function parseOfx(text: string): ParsedTxn[] {
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  const rows: ParsedTxn[] = [];
  for (const block of blocks) {
    const postedAt = parseDate(ofxTag(block, "DTPOSTED") || ofxTag(block, "DTUSER"));
    const amountCents = parseMoneyToCents(ofxTag(block, "TRNAMT"));
    const description = ofxTag(block, "NAME") || ofxTag(block, "MEMO") || ofxTag(block, "PAYEE") || "Transaction";
    const memo = ofxTag(block, "MEMO");
    if (!postedAt || amountCents == null || amountCents === 0) continue;
    rows.push({ postedAt, description, amountCents, memo });
  }
  return rows;
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const MONEY_RE = /[-+]?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?-?|[-+]?\$?\(?\d+\.\d{2}\)?-?/g;

function inferYear(text: string, filename = ""): number {
  const fromName = filename.match(/20\d{2}/);
  if (fromName) return Number(fromName[0]);
  const years = Array.from(text.matchAll(/\b(20\d{2})\b/g)).map((m) => Number(m[1]));
  if (years.length) {
    const counts = new Map<number, number>();
    for (const y of years) counts.set(y, (counts.get(y) ?? 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0];
  }
  return new Date().getUTCFullYear();
}

function parseFlexibleDate(raw: string, yearHint: number): Date | null {
  const s = raw.trim();
  const full = parseDate(s);
  if (full) return full;
  const md = s.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (md) {
    const month = +md[1];
    const day = +md[2];
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return new Date(Date.UTC(yearHint, month - 1, day));
  }
  const named = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{2,4}))?$/);
  if (named) {
    const month = MONTHS[named[1].toLowerCase()];
    if (!month) return null;
    let y = named[3] ? +named[3] : yearHint;
    if (y < 100) y += 2000;
    return new Date(Date.UTC(y, month - 1, +named[2]));
  }
  return null;
}

function isNoiseLine(line: string): boolean {
  return /^(page \d|account number|statement period|beginning balance|ending balance|previous balance|new balance|total |deposits and|withdrawals and|customer service|www\.|member fdic)/i.test(
    line.trim(),
  );
}

function amountsOnLine(line: string): { raw: string; index: number }[] {
  const out: { raw: string; index: number }[] = [];
  MONEY_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MONEY_RE.exec(line))) {
    if (!/\.\d{2}/.test(m[0])) continue;
    out.push({ raw: m[0], index: m.index });
  }
  return out;
}

function signedAmount(raw: string, description: string): number | null {
  const cents = parseMoneyToCents(raw);
  if (cents == null || cents === 0) return null;
  if (raw.includes("-") || raw.includes("(") || raw.trim().startsWith("+")) return cents;
  const d = description.toLowerCase();
  if (/(deposit|credit|payroll|refund|interest|transfer from|zelle from|payment received|direct dep)/.test(d)) {
    return Math.abs(cents);
  }
  return -Math.abs(cents);
}

function dateAtStart(line: string, yearHint: number): { postedAt: Date; rest: string } | null {
  const m = line.match(
    /^(\d{1,2}[\/\-.]\d{1,2}(?:[\/\-.]\d{2,4})?|\d{4}-\d{2}-\d{2}|[A-Za-z]{3,9}\.?\s+\d{1,2}(?:,?\s+\d{2,4})?)\b\s*(.*)$/,
  );
  if (!m) return null;
  if (/^[-+]?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?-?$/.test(line.trim())) return null;
  const postedAt = parseFlexibleDate(m[1], yearHint);
  if (!postedAt) return null;
  return { postedAt, rest: m[2].trim() };
}

export function parsePlainText(text: string, filename = ""): ParsedTxn[] {
  const yearHint = inferYear(text, filename);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const rows: ParsedTxn[] = [];
  let pendingDate: Date | null = null;
  let pendingDesc: string[] = [];

  function flush(amountRaw: string) {
    const description = pendingDesc.join(" ").replace(/\s+/g, " ").trim();
    const amountCents = signedAmount(amountRaw, description);
    if (!pendingDate || !description || amountCents == null) return;
    rows.push({ postedAt: pendingDate, description, amountCents, memo: "" });
    pendingDesc = [];
  }

  for (const line of lines) {
    if (isNoiseLine(line)) continue;
    const started = dateAtStart(line, yearHint);
    const monies = amountsOnLine(line);

    if (started) {
      pendingDate = started.postedAt;
      pendingDesc = started.rest ? [started.rest] : [];
      if (monies.length) {
        const amount = monies.length >= 2 ? monies[monies.length - 2] : monies[0];
        const desc = started.rest.slice(0, Math.max(0, amount.index - (line.length - started.rest.length))).trim() || started.rest;
        pendingDesc = [desc.replace(/[-+]?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?-?/g, "").trim() || desc];
        flush(amount.raw);
      }
      continue;
    }

    if (pendingDate && monies.length && !pendingDesc.length) {
      pendingDesc = [line.replace(/[-+]?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?-?/g, "").trim()];
      const amount = monies.length >= 2 ? monies[monies.length - 2] : monies[0];
      flush(amount.raw);
      continue;
    }

    if (pendingDate && monies.length) {
      pendingDesc.push(line.replace(/[-+]?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?-?/g, "").trim());
      const amount = monies.length >= 2 ? monies[monies.length - 2] : monies[0];
      flush(amount.raw);
      continue;
    }

    if (pendingDate) pendingDesc.push(line);
  }

  return rows;
}

async function extractPdfLines(buf: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.js");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const rows = new Map<number, { x: number; str: string }[]>();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const x = item.transform[4] ?? 0;
      const y = Math.round((item.transform[5] ?? 0) * 2) / 2;
      const list = rows.get(y) ?? [];
      list.push({ x, str: item.str });
      rows.set(y, list);
    }
    const lines = Array.from(rows.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([, parts]) =>
        parts
          .sort((a, b) => a.x - b.x)
          .map((p) => p.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter(Boolean);
    pages.push(lines.join("\n"));
  }
  return pages.join("\n");
}

export async function parsePdf(buf: Buffer, filename = ""): Promise<ParsedTxn[]> {
  const text = await extractPdfLines(buf);
  return parsePlainText(text, filename);
}

export async function parseStatementFile(filename: string, buf: Buffer): Promise<ParsedTxn[]> {
  const lower = filename.toLowerCase();
  const text = buf.toString("utf8");
  if (lower.endsWith(".ofx") || lower.endsWith(".qfx") || lower.endsWith(".qbo") || /<OFX>/i.test(text) || /<STMTTRN>/i.test(text)) {
    const rows = parseOfx(text);
    if (rows.length) return rows;
  }
  if (lower.endsWith(".pdf") || buf.subarray(0, 4).toString() === "%PDF") {
    return parsePdf(buf, filename);
  }
  const csv = parseCsv(text);
  if (csv.length) return csv;
  return parsePlainText(text, filename);
}
