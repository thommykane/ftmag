/** Minimal docx reader (zip central directory + zlib), no dependencies. */
import fs from "fs";
import zlib from "zlib";

function readEntry(buf, name) {
  // locate end of central directory
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const off = buf.readUInt32LE(p + 42);
    const fname = buf.toString("utf8", p + 46, p + 46 + nlen);
    if (fname === name) {
      const lnlen = buf.readUInt16LE(off + 26);
      const lelen = buf.readUInt16LE(off + 28);
      const start = off + 30 + lnlen + lelen;
      const data = buf.subarray(start, start + csize);
      return method === 0 ? data : zlib.inflateRawSync(data);
    }
    p += 46 + nlen + elen + clen;
  }
  return null;
}

const ent = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));

export function docxText(path) {
  try {
    const buf = fs.readFileSync(path);
    const xmlB = readEntry(buf, "word/document.xml");
    if (!xmlB) return { text: "", links: [] };
    let xml = xmlB.toString("utf8");
    const relB = readEntry(buf, "word/_rels/document.xml.rels");
    const rels = relB ? relB.toString("utf8") : "";
    const links = [];
    for (const m of rels.matchAll(/Target="(https?:\/\/[^"]+)"[^>]*TargetMode="External"/g)) links.push(ent(m[1]));
    for (const m of rels.matchAll(/TargetMode="External"[^>]*Target="(https?:\/\/[^"]+)"/g)) links.push(ent(m[1]));
    xml = xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, " ").replace(/<w:br[^>]*\/>/g, "\n");
    let text = ent(xml.replace(/<[^>]+>/g, ""));
    text = text.replace(/\n{3,}/g, "\n\n").trim();
    return { text, links: [...new Set(links)] };
  } catch (e) {
    return { text: "", links: [], error: String(e) };
  }
}
