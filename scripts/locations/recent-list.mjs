import fs from "fs";
import { CSV_DESTS } from "./csv-destinations.mjs";
// Already covered by an existing page (region/alias) even though names differ
const SKIP = new Set(["St. Petersburg|FL", "River Parishes|LA", "Tawas City|MI", "The North Shore|WI", "York County|VA", "Chowan County|NC", "Lowell|MA", "Gilmer County|GA", "Sandusky|OH", "Georgetown|SC", "Elkins|WV"]);
const missing = JSON.parse(fs.readFileSync(".tmp-locations/csv-missing.json", "utf8"));
const out = missing.filter((m) => !SKIP.has(m.name + "|" + m.st)).map((m) => ({ name: m.name, state: m.st, kind: m.kind, domainHint: m.dom }));
fs.writeFileSync(".tmp-locations/recent-list.json", JSON.stringify(out, null, 1));
const N = 4, per = Math.ceil(out.length / N);
for (let i = 0; i < N; i++) fs.writeFileSync(`.tmp-locations/recent-${i + 1}.json`, JSON.stringify(out.slice(i * per, (i + 1) * per), null, 1));
console.log(out.length, per);
console.log(out.map((o) => o.name + ", " + o.state).join("; "));
