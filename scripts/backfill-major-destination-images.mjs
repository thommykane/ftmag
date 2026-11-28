/**
 * Backfill remaining destination images via Openverse + Flickr-friendly download headers.
 * Run: node scripts/backfill-major-destination-images.mjs
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";

const ROOT = process.cwd();
const PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp-major-destinations-plan.json"), "utf8"));
const OUT = path.join(ROOT, "public", "destinations", "major-destinations-web");
const MANIFEST_PATH = path.join(OUT, "manifest.json");
const TS_PATH = path.join(ROOT, "src", "data", "destinations", "majorDestinationsPlaces.ts");
const UA_API = "FTMAGDestinationBot/1.0 (foodandtravelmagazine.com; editorial research)";
const UA_BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));

function badTitle(t = "") {
  return /flag|seal|logo|coat of arms|map of|locator|svg|cosmetics|packaging|screenshot|diagram|chart|wordmark|under construction/i.test(
    t,
  );
}

async function openverse(query) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=20`;
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA_API } });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}

async function collect(place) {
  const queries = [`${place.placeName} ${place.stateName}`, place.placeName];
  const items = [];
  for (const q of queries) {
    const results = await openverse(q);
    await sleep(300);
    for (const r of results) {
      if (badTitle(r.title)) continue;
      if (!r.url && !r.thumbnail) continue;
      if (r.url && /\.svg($|\?)/i.test(r.url)) continue;
      items.push(r);
      if (items.length >= 14) break;
    }
    if (items.length >= 8) break;
  }
  return items;
}

async function fetchImageBuffer(item) {
  const attempts = [];
  if (item.url) {
    attempts.push({
      url: item.url,
      headers: {
        "User-Agent": UA_BROWSER,
        Referer: item.url.includes("flickr") ? "https://www.flickr.com/" : "https://openverse.org/",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
    });
  }
  if (item.thumbnail) {
    attempts.push({
      url: item.thumbnail,
      headers: { "User-Agent": UA_API, Accept: "image/*" },
    });
  }
  for (const a of attempts) {
    try {
      const res = await fetch(a.url, { headers: a.headers, redirect: "follow" });
      if (!res.ok) continue;
      const ctype = res.headers.get("content-type") || "";
      if (!ctype.includes("image") && !ctype.includes("octet-stream")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 8000) continue;
      return buf;
    } catch {
      /* next */
    }
  }
  return null;
}

async function download(place, items) {
  const dir = path.join(OUT, place.placeSlug);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    if (/\.jpe?g$/i.test(f)) fs.unlinkSync(path.join(dir, f));
  }
  const written = [];
  let i = 0;
  for (const item of items) {
    if (written.length >= 6) break;
    const buf = await fetchImageBuffer(item);
    if (!buf) continue;
    try {
      const name = `${String(i + 1).padStart(2, "0")}-image.jpg`;
      const dest = path.join(dir, name);
      await sharp(buf, { failOn: "none", limitInputPixels: false })
        .rotate()
        .resize({ width: 1920, height: 1440, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 78, mozjpeg: true })
        .toFile(dest);
      if (fs.statSync(dest).size < 8000) {
        fs.unlinkSync(dest);
        continue;
      }
      written.push(`/destinations/major-destinations-web/${place.placeSlug}/${name}`);
      i += 1;
    } catch {
      /* skip */
    }
  }
  return written;
}

const need = PLAN.create.filter((p) => !(manifest[p.placeSlug]?.length > 0));
console.log("backfilling remaining:", need.length);

for (const place of need) {
  process.stdout.write(`→ ${place.placeSlug} `);
  const items = await collect(place);
  const images = await download(place, items);
  manifest[place.placeSlug] = images;
  console.log(`items ${items.length} imgs ${images.length}`);
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  await sleep(200);
}

let ts = fs.readFileSync(TS_PATH, "utf8");
for (const [slug, images] of Object.entries(manifest)) {
  const hero = images[0] || "";
  const gallery = JSON.stringify(images.slice(1));
  const re = new RegExp(
    `(placeSlug: "${slug}"[\\s\\S]*?heroImage: )"[^"]*"([\\s\\S]*?gallery: )\\[[^\\]]*\\]`,
    "m",
  );
  if (!re.test(ts)) continue;
  ts = ts.replace(re, `$1${JSON.stringify(hero)}$2${gallery}`);
}
fs.writeFileSync(TS_PATH, ts);
console.log(
  "done. with images:",
  Object.values(manifest).filter((a) => a.length).length,
  "/",
  Object.keys(manifest).length,
);
