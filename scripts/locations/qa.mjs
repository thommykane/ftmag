import fs from "fs";
const t = fs.readFileSync("src/data/destinations/locationsData.ts", "utf8");
const body = t.slice(t.indexOf("export const LOCATIONS_NEW_PLACES"));
const parts = body.split(/export const /).slice(1);
const parse = (s) => { const a = s.slice(s.indexOf("=") + 1); return JSON.parse(a.slice(0, a.lastIndexOf(";")).trim()); };
const np = parse(parts[0]), ng = parse(parts[1]), po = parse(parts[2]), go = parse(parts[3]);
const all = [
  ...np.map((v) => ["NEW " + v.stateSlug + "/" + v.placeSlug, v]),
  ...ng.map((v) => ["NEWG " + v.stateSlug + "/" + v.visitSlug, v]),
  ...Object.entries(po).map(([k, v]) => ["OV " + k, v]),
  ...Object.entries(go).map(([k, v]) => ["OVG " + k, v]),
];
const words = (v) => (v.paragraphs || []).join(" ").split(/\s+/).filter(Boolean).length;
console.log("total", all.length);
for (const [k, v] of all) {
  const w = v.paragraphs ? words(v) : 0;
  const flags = [];
  if (v.paragraphs) {
    if (w < 250) flags.push("SHORT" + w);
    if (w > 1100) flags.push("LONG" + w);
    if (!v.title || v.title.length < 8) flags.push("NOTITLE");
    if (v.title && /^(title|headline|line)/i.test(v.title)) flags.push("TITLELABEL");
    if ((v.paragraphs || []).some((p) => /lorem ipsum|insertion order|\[.*\]|photo credit|word count|characters for/i.test(p))) flags.push("JUNK");
    if (v.paragraphs.some((p) => p.length > 1800)) flags.push("HUGEPARA");
  }
  if (flags.length) console.log(k, "|", (v.title || "").slice(0, 70), "|", flags.join(","));
}
