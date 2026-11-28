import fs from "fs";
const t = fs.readFileSync("src/data/destinations/locationsData.ts", "utf8");
const body = t.slice(t.indexOf("export const LOCATIONS_NEW_PLACES"));
const parts = body.split(/export const /).slice(1);
const parse = (s) => { const a = s.slice(s.indexOf("=") + 1); return JSON.parse(a.slice(0, a.lastIndexOf(";")).trim()); };
const np = parse(parts[0]), ng = parse(parts[1]), po = parse(parts[2]), go = parse(parts[3]);
const pat = new RegExp(process.argv[2] || "laredo|fresno|gun-lake|mobile|fairfield", "i");
const show = (k, v) => {
  console.log("==", k, "|", v.title, "| dek:", (v.dek || "").slice(0, 100));
  console.log("   paras", v.paragraphs?.length, "words", (v.paragraphs || []).join(" ").split(/\s+/).length, "hero", v.heroImage, "gallery", v.gallery?.length, "cta", v.ctaUrl);
  for (const p of (v.paragraphs || []).slice(0, 3)) console.log("   -", p.slice(0, 140));
  console.log("   last:", (v.paragraphs || []).slice(-1)[0]?.slice(0, 140));
};
for (const [k, v] of Object.entries(po)) if (pat.test(k)) show(k, v);
for (const [k, v] of Object.entries(go)) if (pat.test(k)) show(k, v);
for (const v of np) if (pat.test(v.placeSlug)) show("NEW " + v.stateSlug + "/" + v.placeSlug, v);
for (const v of ng) if (pat.test(v.visitSlug)) show("NEWG " + v.stateSlug + "/" + v.visitSlug, v);
console.log("counts", np.length, ng.length, Object.keys(po).length, Object.keys(go).length);
