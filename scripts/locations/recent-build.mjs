/** Build src/data/destinations/recentDestinations.ts from .tmp-locations/recent-out-*.json (+ one sideloaded image each). */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { STATES, slugify } from "./states.mjs";

const OUT = ".tmp-locations";
const entries = [];
for (const f of fs.readdirSync(OUT).filter((x) => /^recent-out-\d+\.json$/.test(x)).sort()) entries.push(...JSON.parse(fs.readFileSync(path.join(OUT, f), "utf8")));
const imgCachePath = path.join(OUT, "recent-images.json");
const imgCache = fs.existsSync(imgCachePath) ? JSON.parse(fs.readFileSync(imgCachePath, "utf8")) : {};

const UA_API = "FTMAGDestinationBot/1.0 (foodandtravelmagazine.com; editorial research)";
const UA_BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bad = (t = "") => /flag|seal|logo|coat of arms|map of|locator|svg|cosmetics|packaging|screenshot|diagram|chart|wordmark|under construction|poster|brochure/i.test(t);

async function openverse(q) {
  for (let a = 0; a < 3; a++) {
    const res = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20&mature=false`, { headers: { Accept: "application/json", "User-Agent": UA_API } });
    if (res.ok) { const d = await res.json(); return Array.isArray(d.results) ? d.results : []; }
    await sleep(1500);
  }
  return [];
}
async function getBuf(item) {
  const tries = [];
  if (item.url) tries.push({ url: item.url, headers: { "User-Agent": UA_BROWSER, Referer: item.url.includes("flickr") ? "https://www.flickr.com/" : "https://openverse.org/", Accept: "image/*,*/*;q=0.8" } });
  if (item.thumbnail) tries.push({ url: item.thumbnail, headers: { "User-Agent": UA_API, Accept: "image/*" } });
  for (const t of tries) {
    try {
      const r = await fetch(t.url, { headers: t.headers, redirect: "follow" });
      if (!r.ok) continue;
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length > 15000) return b;
    } catch { /* next */ }
  }
  return null;
}

const places = [], guides = [];
const report = [];
for (const e of entries) {
  const [stateSlug, stateName] = STATES[e.state];
  const slug0 = slugify(e.name);
  const isGuide = e.kind === "region";
  const slug = isGuide ? "visit-" + slug0 : slug0;
  const dirKey = `${stateSlug}/${slug}`;
  let image = imgCache[dirKey];
  if (!image || !fs.existsSync("public" + image)) {
    image = "";
    const dir = path.join("public", "destinations", "recent-web", dirKey);
    fs.mkdirSync(dir, { recursive: true });
    const queries = [e.imageQuery, `${e.name} ${stateName}`, e.name].filter(Boolean);
    outer: for (const q of queries) {
      const results = (await openverse(q)).filter((r) => !bad(r.title) && (r.url || r.thumbnail) && !(r.url && /\.svg($|\?)/i.test(r.url)));
      results.sort((a, b) => ((b.width || 0) >= (b.height || 0) ? 1 : 0) - ((a.width || 0) >= (a.height || 0) ? 1 : 0) || (b.width || 0) - (a.width || 0));
      for (const r of results.slice(0, 8)) {
        const b = await getBuf(r);
        if (!b) continue;
        try {
          const dest = path.join(dir, "01-photo.jpg");
          await sharp(b, { failOn: "none", limitInputPixels: false }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 72, mozjpeg: true }).toFile(dest);
          const m = await sharp(dest).metadata();
          if ((m.width || 0) < 600) { fs.unlinkSync(dest); continue; }
          image = `/destinations/recent-web/${dirKey}/01-photo.jpg`;
          break outer;
        } catch { /* next */ }
      }
      await sleep(400);
    }
    imgCache[dirKey] = image;
    fs.writeFileSync(imgCachePath, JSON.stringify(imgCache, null, 1));
    if (!image) report.push("NO IMAGE " + dirKey);
  }
  const url = e.websiteUrl && /^https?:\/\//i.test(e.websiteUrl) ? e.websiteUrl : e.websiteUrl ? "https://" + e.websiteUrl : "";
  const cta = url ? { ctaUrl: url, ctaLabel: `Visit ${e.name}` } : {};
  if (!url) report.push("NO URL " + dirKey);
  const paragraphs = e.paragraphs.map((p) => p.trim()).filter(Boolean);
  const words = paragraphs.join(" ").split(/\s+/).length;
  if (words >= 200) report.push(`TOO LONG ${dirKey} ${words}`);
  if (isGuide) {
    guides.push({ stateSlug, visitSlug: slug, linkLabel: `Visit ${e.name}`, placeName: e.name, stateName, title: e.title, dek: e.dek, heroImage: image, gallery: [], paragraphs, ...cta });
  } else {
    places.push({ kind: e.kind, stateSlug, placeSlug: slug, placeName: e.name, stateName, linkLabel: e.name, title: e.title, dek: e.dek, heroImage: image, gallery: [], paragraphs, ...cta });
  }
}

const file = `import type { FallPlace } from "./fall2026Places";
import type { VisitGuide } from "./visitGuides";

/** Placeholder pages for advertisers (short article + one stock image) until tourism boards supply their own assets. */
export const RECENT_PLACES: FallPlace[] = ${JSON.stringify(places, null, 2)};

export const RECENT_GUIDES: VisitGuide[] = ${JSON.stringify(guides, null, 2)};
`;
fs.writeFileSync("src/data/destinations/recentDestinations.ts", file);
fs.writeFileSync(path.join(OUT, "recent-report.txt"), report.join("\n"));
console.log("places", places.length, "guides", guides.length, "issues", report.length);
console.log(report.join("\n"));
