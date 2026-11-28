import fs from "fs";
import path from "path";
const places = JSON.parse(fs.readFileSync(".tmp-locations/places.json", "utf8"));
const inv = Object.fromEntries(JSON.parse(fs.readFileSync(".tmp-locations/inventory.json", "utf8")).map((i) => [i.id, i]));
function walk(d, o = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p); } return o; }
const out = [];
for (const p of places.filter((x) => !x.article)) {
  const files = [];
  for (const c of p.contributors) {
    const i = inv[c.id];
    for (const f of walk(i.path)) {
      const ext = path.extname(f).toLowerCase();
      if ([".pdf", ".pages", ".doc", ".txt", ".rtf", ".odt"].includes(ext)) files.push({ id: c.id, issue: i.issue, file: f });
    }
  }
  if (files.length) out.push({ key: p.key, placeName: p.placeName, stateName: p.stateName, kind: p.kind, files });
}
fs.writeFileSync(".tmp-locations/noart-candidates.json", JSON.stringify(out, null, 1));
console.log(out.length);
for (const o of out) console.log(o.key, "|", o.files.map((f) => path.basename(f.file)).slice(0, 4).join(" ; "));
