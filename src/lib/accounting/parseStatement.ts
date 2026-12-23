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
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }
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

export function parsePlainText(text: string): ParsedTxn[] {
  const rows: ParsedTxn[] = [];
  const lineRe =
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}-\d{2}-\d{2})\s+(.+?)\s+(-?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?)/g;
  for (const line of text.split(/\r?\n/)) {
    lineRe.lastIndex = 0;
    const m = lineRe.exec(line);
    if (!m) continue;
    const postedAt = parseDate(m[1]);
    const amountCents = parseMoneyToCents(m[3]);
    if (!postedAt || amountCents == null || amountCents === 0) continue;
    rows.push({ postedAt, description: m[2].trim(), amountCents, memo: "" });
  }
  return rows;
}

export async function parsePdf(buf: Buffer): Promise<ParsedTxn[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.js");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ");
    parts.push(line);
  }
  return parsePlainText(parts.join("\n"));
}

export async function parseStatementFile(filename: string, buf: Buffer): Promise<ParsedTxn[]> {
  const lower = filename.toLowerCase();
  const text = buf.toString("utf8");
  if (lower.endsWith(".ofx") || lower.endsWith(".qfx") || lower.endsWith(".qbo") || /<OFX>/i.test(text) || /<STMTTRN>/i.test(text)) {
    const rows = parseOfx(text);
    if (rows.length) return rows;
  }
  if (lower.endsWith(".pdf") || buf.subarray(0, 4).toString() === "%PDF") {
    return parsePdf(buf);
  }
  const csv = parseCsv(text);
  if (csv.length) return csv;
  return parsePlainText(text);
}
