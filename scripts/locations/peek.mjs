import fs from "fs";
const t = fs.readFileSync("src/data/destinations/locationsData.ts", "utf8");
const body = t.slice(t.indexOf("export const LOCATIONS_NEW_PLACES"));
const parts = body.split(/export const /).slice(1);
const parse = (s) => { const a = s.slice(s.indexOf("=") + 1); return JSON.parse(a.slice(0, a.lastIndexOf(";")).trim()); };
const [np, ng, po, go] = parts.map(parse);
const key = process.argv[2];
const v = po[key] || go[key] || np.find((x) => key.endsWith("/" + x.placeSlug)) || ng.find((x) => key.endsWith("/" + x.visitSlug));
if (!v) { console.log("not found"); process.exit(); }
console.log(v.title, "|", v.dek);
(v.paragraphs || []).forEach((p, i) => console.log(i, p.length, p.slice(0, +(process.argv[3] || 90))));
