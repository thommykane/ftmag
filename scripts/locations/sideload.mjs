/** Sideload photos (Openverse) for NEW places that have no images in the archive folders. */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { slugify } from "./states.mjs";

const OUT = ".tmp-locations";
const places = JSON.parse(fs.readFileSync(path.join(OUT, "places.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "images-manifest.json"), "utf8"));
const smPath = path.join(OUT, "sideload-manifest.json");
const sm = fs.existsSync(smPath) ? JSON.parse(fs.readFileSync(smPath, "utf8")) : {};
const recovered = fs.existsSync(path.join(OUT, "recovered-articles.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "recovered-articles.json"), "utf8")) : {};
const UA_API = "FTMAGDestinationBot/1.0 (foodandtravelmagazine.com; editorial research)";
const UA_BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bad = (t = "") => /flag|seal|logo|coat of arms|map of|locator|svg|cosmetics|packaging|screenshot|diagram|chart|wordmark|under construction/i.test(t);

async function openverse(q) {
  const res = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20`, { headers: { Accept: "application/json", "User-Agent": UA_API } });
  if (!res.ok) return [];
  const d = await res.json();
  return Array.isArray(d.results) ? d.results : [];
}
async function buf(item) {
  const tries = [];
  if (item.url) tries.push({ url: item.url, headers: { "User-Agent": UA_BROWSER, Referer: item.url.includes("flickr") ? "https://www.flickr.com/" : "https://openverse.org/", Accept: "image/*,*/*;q=0.8" } });
  if (item.thumbnail) tries.push({ url: item.thumbnail, headers: { "User-Agent": UA_API, Accept: "image/*" } });
  for (const t of tries) {
    try {
      const r = await fetch(t.url, { headers: t.headers, redirect: "follow" });
      if (!r.ok) continue;
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length > 8000) return b;
    } catch { /* next */ }
  }
  return null;
}

const need = places.filter((p) => !p.existing && !(manifest[p.key]?.images?.length) && (p.article || recovered[p.key]));
console.log("need sideload", need.length);
for (const p of need) {
  if (sm[p.key]?.length) continue;
  const base = slugify(p.placeName);
  const slug = p.kind === "city" || p.kind === "county" ? base : "visit-" + base;
  const dirKey = p.stateSlug + "/" + slug;
  const dir = path.join("public", "destinations", "locations-web", dirKey);
  fs.mkdirSync(dir, { recursive: true });
  let items = [];
  for (const q of [`${p.placeName} ${p.stateName}`, p.placeName]) {
    for (const r of await openverse(q)) {
      if (bad(r.title) || (!r.url && !r.thumbnail) || (r.url && /\.svg($|\?)/i.test(r.url))) continue;
      items.push(r);
    }
    await sleep(300);
    if (items.length >= 8) break;
  }
  const out = [];
  for (const it of items) {
    if (out.length >= 6) break;
    const b = await buf(it);
    if (!b) continue;
    try {
      const name = `${String(out.length + 1).padStart(2, "0")}-photo.jpg`;
      await sharp(b, { failOn: "none", limitInputPixels: false }).rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 68, mozjpeg: true }).toFile(path.join(dir, name));
      out.push("/destinations/locations-web/" + dirKey + "/" + name);
    } catch { /* skip */ }
  }
  sm[p.key] = out;
  console.log(p.key, items.length, out.length);
  fs.writeFileSync(smPath, JSON.stringify(sm, null, 1));
}
