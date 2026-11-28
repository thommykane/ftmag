/**
 * Select + optimize images from the newest folder(s) for each place.
 * Output: public/destinations/locations-web/<state>/<slug>/NN-name.jpg and .tmp-locations/images-manifest.json
 * Usage: node scripts/locations/images.mjs [--only key1,key2] [--max 8]
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { slugify } from "./states.mjs";

sharp.cache(false);
sharp.concurrency(2);

const OUT = ".tmp-locations";
const WEB = path.join("public", "destinations", "locations-web");
const args = process.argv.slice(2);
const argv = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const MAX = +argv("--max", 10);
const only = argv("--only", "") ? new Set(argv("--only", "").split(",")) : null;

const inv = JSON.parse(fs.readFileSync(path.join(OUT, "inventory.json"), "utf8"));
const invById = Object.fromEntries(inv.map((i) => [i.id, i]));
const places = JSON.parse(fs.readFileSync(path.join(OUT, "places.json"), "utf8"));
const manifestPath = path.join(OUT, "images-manifest.json");
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};

const BAD_NAME = /(logo|icon|\bmap\b|flyer|banner|qr[-_ ]?code|poster|brochure|screenshot|thumb|headshot|bio\b|sponsor|\bad\b|_ad_|-ad-|fullpage|full page|insertion)/i;
const BAD_DIR = /(full page ad|social media|videos?|\bads?\b|tear ?sheet|geofenc|logos?)/i;

function finalSlug(p) {
  if (p.existing) return { slug: p.existing.slug, dirKey: p.existing.stateSlug + "/" + p.existing.slug };
  const base = slugify(p.placeName);
  const slug = p.kind === "city" || p.kind === "county" ? base : "visit-" + base;
  return { slug, dirKey: p.stateSlug + "/" + slug };
}

async function pickFor(p) {
  const picked = [];
  const seen = new Set();
  const seenSig = new Set();
  const sources = [...p.imageSources].sort((a, b) => b.rank - a.rank);
  for (const src of sources) {
    const cands = invById[src.id].images
      .filter((x) => !BAD_DIR.test(x.rel) && !BAD_NAME.test(path.basename(x.rel)) && x.size >= 60 * 1024)
      .sort((a, b) => a.rel.localeCompare(b.rel, undefined, { numeric: true }));
    const meta = [];
    for (const c of cands) {
      const stem = path.basename(c.rel, path.extname(c.rel)).toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(copy|\d)+$/g, "");
      try {
        const m = await sharp(c.path, { failOn: "none" }).metadata();
        if (!m.width || m.width < 700) continue;
        const sig = `${m.width}x${m.height}:${c.size}`;
        if (seenSig.has(sig) || seen.has(stem + m.width)) continue;
        seenSig.add(sig); seen.add(stem + m.width);
        meta.push({ ...c, w: m.width, h: m.height, area: m.width * m.height, stem });
      } catch { /* unreadable */ }
    }
    // hero preference: biggest landscape first, rest in folder order
    const land = meta.filter((m) => m.w >= m.h * 1.2).sort((a, b) => b.area - a.area);
    const hero = land[0] || meta.sort((a, b) => b.area - a.area)[0];
    const rest = meta.filter((m) => m !== hero);
    const order = hero ? [hero, ...rest] : rest;
    for (const o of order) {
      if (picked.length >= MAX) break;
      if (!picked.some((x) => x.path === o.path)) picked.push({ ...o, from: src.id });
    }
    // Only fall back to older issues when the newest folder gave very few photos
    if (picked.length >= 4) break;
  }
  return picked;
}

async function optimize(file, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(file, { failOn: "none" })
    .rotate()
    .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 68, mozjpeg: true })
    .toFile(dest);
}

let done = 0;
for (const p of places) {
  if (only && !only.has(p.key)) continue;
  const { slug, dirKey } = finalSlug(p);
  const picked = await pickFor(p);
  const dir = path.join(WEB, dirKey);
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  const outs = [];
  let n = 0;
  for (const pi of picked) {
    n++;
    const stem = slugify(path.basename(pi.rel, path.extname(pi.rel))).slice(0, 40) || "image";
    const name = `${String(n).padStart(2, "0")}-${stem}.jpg`;
    try {
      await optimize(pi.path, path.join(dir, name));
      outs.push("/destinations/locations-web/" + dirKey + "/" + name);
    } catch (e) {
      n--;
    }
  }
  manifest[p.key] = { dirKey, slug, images: outs, sources: [...new Set(picked.map((x) => x.from))] };
  done++;
  if (done % 10 === 0) { fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1)); console.log("progress", done, "/", places.length); }
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
const withImgs = Object.values(manifest).filter((m) => m.images.length).length;
console.log("places", Object.keys(manifest).length, "with images", withImgs);
