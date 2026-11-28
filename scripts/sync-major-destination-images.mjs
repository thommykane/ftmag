/** Sync hero/gallery in majorDestinationsPlaces.ts from the image manifest. */
import fs from "fs";

const MANIFEST = "public/destinations/major-destinations-web/manifest.json";
const TS = "src/data/destinations/majorDestinationsPlaces.ts";

const m = JSON.parse(fs.readFileSync(MANIFEST, "utf8").replace(/^\uFEFF/, ""));
for (const [slug, arr] of Object.entries(m)) m[slug] = arr.filter((p) => fs.existsSync("public" + p));
fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2));

let ts = fs.readFileSync(TS, "utf8");
for (const [slug, images] of Object.entries(m)) {
  const hero = JSON.stringify(images[0] || "");
  const gallery = JSON.stringify(images.slice(1));
  const re = new RegExp(`(placeSlug: "${slug}"[\\s\\S]*?heroImage: )"[^"]*"([\\s\\S]*?gallery: )\\[[^\\]]*\\]`, "m");
  if (re.test(ts)) ts = ts.replace(re, (_all, a, b) => `${a}${hero}${b}${gallery}`);
}
fs.writeFileSync(TS, ts);
console.log("cities with photos", Object.values(m).filter((a) => a.length).length, "of", Object.keys(m).length);
