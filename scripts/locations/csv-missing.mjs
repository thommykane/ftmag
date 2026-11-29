import fs from "fs";
import { STATES, normTokens, normKey } from "./states.mjs";
import { CSV_DESTS } from "./csv-destinations.mjs";
const existing = JSON.parse(fs.readFileSync(".tmp-locations/existing.json", "utf8"));
const missing = [], matched = [];
for (const [name, st, kind, dom] of CSV_DESTS) {
  const [stateSlug] = STATES[st];
  const cands = existing.filter((e) => e.stateSlug === stateSlug);
  const tk = normTokens(name);
  let hit = cands.filter((e) => normKey(e.name) === normKey(name));
  if (!hit.length) hit = cands.filter((e) => { const t = normTokens(e.name); return t.length && tk.length && t[0] === tk[0] && (t.every((x) => tk.includes(x)) || tk.every((x) => t.includes(x))); });
  if (hit.length) matched.push(`${name}, ${st} -> ${hit.map((h) => h.kind + ":" + h.slug).join(",")}`);
  else missing.push({ name, st, kind, dom, near: cands.filter((e) => tk.some((t) => normTokens(e.name).includes(t))).map((e) => e.kind + ":" + e.slug) });
}
fs.writeFileSync(".tmp-locations/csv-missing.json", JSON.stringify(missing, null, 1));
fs.writeFileSync(".tmp-locations/csv-matched.txt", matched.join("\n"));
console.log("total", CSV_DESTS.length, "matched", matched.length, "missing", missing.length);
for (const m of missing) console.log(m.name + ", " + m.st, "|", m.kind, "|", m.near.join(","));
