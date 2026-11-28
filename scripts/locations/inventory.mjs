/** Inventory 'public/Locations Data'. Writes .tmp-locations/inventory.json and text/<id>.txt */
import fs from "fs";
import path from "path";
import { docxText } from "./docx.mjs";

const ROOT = path.join("public", "Locations Data");
const OUT = ".tmp-locations";
fs.mkdirSync(path.join(OUT, "text"), { recursive: true });

const IMG_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const SEASONS = { spring: 0, summer: 1, fall: 2, winter: 3 };

function issueRank(name) {
  const n = name.toLowerCase();
  const y = n.match(/(20\d\d)/);
  const year = y ? +y[1] : 0;
  let s = 0;
  for (const [k, v] of Object.entries(SEASONS)) if (n.includes(k) || (k === "spring" && n.includes("sping"))) s = v;
  if (/fall[\s-]+winter/.test(n)) s = 3;
  return year * 10 + s + (n.includes("part 2") ? 0.5 : 0);
}

const dirs = (p) => fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

const tops = [];
for (const a of dirs(ROOT)) {
  const ap = path.join(ROOT, a);
  if (/20(22|23|24|25)\s*$/.test(a)) for (const b of dirs(ap)) tops.push([path.join(ap, b), b]);
  else if (/Winter 2026/i.test(a)) tops.push([path.join(ap, "Full Packages"), a]);
  else tops.push([ap, a]);
}

const SKIP_FOLDER = /^(z[-\s]|z$|print files|tear ?sheets?|geo$|geo ?fencing|full page ads|our content|x-|pickups$|z -template)/i;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const docScore = (p) => {
  const n = path.basename(p).toLowerCase();
  let sc = 0;
  if (n.includes("proof")) sc += 10;
  if (n.includes("final") || n.includes("approved")) sc += 5;
  if (p.toLowerCase().includes("editorial")) sc += 3;
  if (/(invoice|contract|social|caption|script|insertion|ad copy|geo)/.test(n)) sc -= 8;
  return sc;
};

const inv = [];
let idc = 0;
for (const [issuePath, issueName] of tops) {
  const rank = issueRank(issueName);
  for (const d of dirs(issuePath)) {
    const dp = path.join(issuePath, d);
    idc++;
    const id = "f" + String(idc).padStart(4, "0");
    const files = walk(dp);
    const docs = files.filter((p) => p.toLowerCase().endsWith(".docx") && !path.basename(p).startsWith("~$"));
    const images = files
      .filter((p) => IMG_EXT.has(path.extname(p).toLowerCase()))
      .map((p) => ({ path: p, rel: path.relative(dp, p), size: fs.statSync(p).size }));
    const sorted = [...docs].sort((a, b) => docScore(b) - docScore(a) || a.localeCompare(b));
    const best = sorted[0] || null;
    let text = "", links = [];
    if (best) {
      ({ text, links } = docxText(best));
      fs.writeFileSync(path.join(OUT, "text", id + ".txt"), text);
    }
    const urls = new Set(links);
    for (const m of text.matchAll(/https?:\/\/[^\s)\]>"']+/g)) urls.add(m[0].replace(/[.,;]+$/, ""));
    for (const m of text.matchAll(/\bwww\.[a-z0-9\-.]+\.[a-z]{2,}[^\s)\]>"']*/gi)) urls.add("http://" + m[0].replace(/[.,;]+$/, ""));
    inv.push({
      id, issue: issueName, rank, folder: d, path: dp,
      skipName: SKIP_FOLDER.test(d),
      doc: best,
      docNames: sorted.map((p) => path.relative(dp, p)),
      docChars: text.length,
      urls: [...urls].slice(0, 12),
      nImages: images.length,
      images,
      head: text.slice(0, 500).replace(/\n+/g, " | "),
    });
  }
}
fs.writeFileSync(path.join(OUT, "inventory.json"), JSON.stringify(inv, null, 1));
console.log("folders", inv.length, "withDoc", inv.filter((i) => i.doc).length, "withImages", inv.filter((i) => i.nImages).length);
