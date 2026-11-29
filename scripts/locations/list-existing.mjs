import fs from "fs";
import path from "path";

const root = path.join(process.cwd(), "src/data/destinations");
const files = [
  "fall2026Places.ts", "fallWinter2025Places.ts", "springSummer2025Places.ts", "locationsData.ts",
  "majorDestinationsPlaces.ts", "summer2026Guides.ts", "spring2026Guides.ts",
];
const out = [];
for (const f of files) {
  const t = fs.readFileSync(path.join(root, f), "utf8");
  for (const b of t.split(/\n  \{\n/)) {
    const g = (re) => (b.match(re) || [])[1];
    const slug = g(/"?(?:placeSlug|visitSlug)"?:\s*"([^"]+)"/);
    const name = g(/"?placeName"?:\s*"([^"]+)"/);
    const state = g(/"?stateSlug"?:\s*"([^"]+)"/);
    if (!slug || !name || !state) continue;
    out.push({
      file: f, kind: g(/"?kind"?:\s*"(\w+)"/) || "guide", stateSlug: state, slug, name,
      linkLabel: g(/"?linkLabel"?:\s*"([^"]+)"/),
      hero: g(/"?heroImage"?:\s*"([^"]*)"/),
      ctaUrl: g(/"?ctaUrl"?:\s*"([^"]*)"/) || "",
    });
  }
}
fs.mkdirSync(".tmp-locations", { recursive: true });
fs.writeFileSync(".tmp-locations/existing.json", JSON.stringify(out, null, 1));
console.log(out.length);
for (const o of out.filter((x) => !x.file.startsWith("major"))) console.log(o.file.slice(0, 8), o.kind, o.stateSlug, o.slug, "|", o.name);
