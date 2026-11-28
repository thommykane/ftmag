/**
 * Generate src/data/destinations/locationsData.ts from .tmp-locations/places.json + images-manifest.json
 */
import fs from "fs";
import path from "path";
import { slugify } from "./states.mjs";
import { docxText } from "./docx.mjs";

const OUT = ".tmp-locations";
const places = JSON.parse(fs.readFileSync(path.join(OUT, "places.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "images-manifest.json"), "utf8"));
const sideload = fs.existsSync(path.join(OUT, "sideload-manifest.json"))
  ? JSON.parse(fs.readFileSync(path.join(OUT, "sideload-manifest.json"), "utf8")) : {};
const extra = {};
for (const f of fs.readdirSync(OUT).filter((x) => /^website-fill-\d+\.json$/.test(x))) {
  try { Object.assign(extra, JSON.parse(fs.readFileSync(path.join(OUT, f), "utf8"))); } catch (e) { console.warn("bad", f); }
}
const recovered = fs.existsSync(path.join(OUT, "recovered-articles.json"))
  ? JSON.parse(fs.readFileSync(path.join(OUT, "recovered-articles.json"), "utf8")) : {};

const fix = (s) =>
  s.replace(/\u00a0/g, " ").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
const URL_ONLY = /^(https?:\/\/|www\.)\S+$/i;
const stripLabel = (s) => s.replace(/^(?:title|headline|head|line|sub|subhead|subheadline|copy|body|dek|deck|article)\s*:\s*/i, "").trim();
function firstSentenceDek(paragraphs) {
  const p = paragraphs.find((x) => !x.startsWith("## ") && x.length > 60) || "";
  const m = p.match(/^(.{60,220}?[.!?])(\s|$)/);
  if (m) return m[1];
  return p.length > 200 ? p.slice(0, 197).replace(/\s+\S*$/, "") + "…" : p;
}

function parseArticle(a) {
  if (!a) return null;
  const docPath = path.join(a.folderPath, a.bestDoc);
  if (!fs.existsSync(docPath)) return null;
  const { text } = docxText(docPath);
  let lines = text.split(/\n/).map(fix).filter(Boolean);
  const skip = new Set((a.skipLines || []).map(fix));
  const title = fix(a.titleLine || "");
  const dek = fix(a.dekLine || "");
  if (a.bodyStartsAfterLine) {
    const idx = lines.findIndex((l) => l === fix(a.bodyStartsAfterLine));
    if (idx >= 0) lines = lines.slice(idx + 1);
  }
  // Cut everything from the first "extra version / captions / web copy" marker onward.
  const CUT = /^(expanded\b|full fall blog|web ?copy\b|web version|website copy|1500 char|for website|photo captions?\b|captions?:|image captions?|social (media )?copy|\d{1,2}_\d{6,8}|\[?photo(graph)?s? (by|credit)|alt text|suggested social)/i;
  const cutAt = lines.findIndex((l, i) => i > 3 && CUT.test(stripLabel(l)));
  if (cutAt > 0) lines = lines.slice(0, cutAt);
  lines = lines.filter((l) => !skip.has(l) && l !== title && l !== dek && !URL_ONLY.test(l) && !/^\[?photo(graph)?s?\b.*(by|credit)/i.test(l)).map(stripLabel).filter(Boolean);
  // drop trailing contact/boilerplate-looking lines
  const paras = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const next = lines[i + 1] || "";
    const isHeading = l.length <= 70 && !/[.!?"\u201d:]$/.test(l) && next.length > 100 && l.split(" ").length <= 10;
    paras.push(isHeading ? "## " + l : l);
  }
  // remove a heading that is the last item
  while (paras.length && paras[paras.length - 1].startsWith("## ")) paras.pop();
  return { title: stripLabel(title), dek: stripLabel(dek), paragraphs: paras };
}

function normalizeUrl(u) {
  if (!u) return "";
  u = u.trim().replace(/[)\].,;]+$/, "");
  if (!/^https?:\/\//i.test(u)) u = "https://" + u.replace(/^\/+/, "");
  try {
    const x = new URL(u);
    return x.origin + (x.pathname === "/" ? "/" : x.pathname.replace(/\/$/, "/")) ;
  } catch { return ""; }
}

const q = (s) => JSON.stringify(s);
const newPlaces = [], newGuides = [], placeOv = {}, guideOv = {};
const stats = { newCity: 0, newCounty: 0, newGuide: 0, overrides: 0, noArticle: 0, noImages: 0, noUrl: 0 };
const report = [];

for (const p of places) {
  let art = parseArticle(p.article);
  if ((!art || art.paragraphs.length < 3) && recovered[p.key] && recovered[p.key].paragraphs?.length >= 3) {
    const r = recovered[p.key];
    art = { title: fix(r.title || ""), dek: fix(r.dek || ""), paragraphs: r.paragraphs.map((x) => (x.startsWith("## ") ? "## " + fix(x.slice(3)) : fix(x))).filter(Boolean) };
    if (r.websiteUrl && !p.websiteUrl) p.websiteUrl = r.websiteUrl;
  }
  const m = manifest[p.key] || { images: [], slug: "" };
  const sl = sideload[p.key] || [];
  const images = m.images.length ? m.images : sl;
  const website = normalizeUrl(p.websiteUrl || extra[p.key] || "");
  const cta = website
    ? { ctaUrl: website, ctaLabel: /^(visit|explore|discover)\b/i.test(p.placeName) ? p.placeName : `Visit ${p.placeName.replace(/^the /i, "The ")}` }
    : null;

  if (p.existing) {
    const ov = {};
    if (art && art.paragraphs.length >= 3) {
      if (art.title) ov.title = art.title;
      ov.dek = art.dek || firstSentenceDek(art.paragraphs);
      ov.paragraphs = art.paragraphs;
    }
    if (m.images.length) { ov.heroImage = m.images[0]; ov.gallery = m.images.slice(1); }
    if (cta) { ov.ctaUrl = cta.ctaUrl; ov.ctaLabel = cta.ctaLabel; }
    if (!Object.keys(ov).length) { report.push("NOCHANGE " + p.key); continue; }
    stats.overrides++;
    if (p.existing.kind === "guide") guideOv[`${p.existing.stateSlug}/${p.existing.slug}`] = ov;
    else placeOv[`${p.existing.stateSlug}/${p.existing.kind}/${p.existing.slug}`] = ov;
    continue;
  }

  // new page
  if (!art || art.paragraphs.length < 3) { stats.noArticle++; report.push("NEW-NO-ARTICLE " + p.key + " " + p.lead.issue); continue; }
  if (!images.length) { stats.noImages++; report.push("NEW-NO-IMAGES " + p.key); }
  if (!cta) { stats.noUrl++; report.push("NEW-NO-URL " + p.key); }
  const base = slugify(p.placeName);
  const dek = art.dek || firstSentenceDek(art.paragraphs) || `A Food & Travel Magazine guide to ${p.placeName}, ${p.stateName}.`;
  const common = {
    stateSlug: p.stateSlug, stateName: p.stateName, placeName: p.placeName,
    title: art.title || `Discover ${p.placeName}`, dek,
    heroImage: images[0] || "", gallery: images.slice(1), paragraphs: art.paragraphs,
    ...(cta || {}),
  };
  if (p.kind === "city" || p.kind === "county") {
    const e = { kind: p.kind, placeSlug: base, ...common, linkLabel: p.placeName };
    // order: kind, stateSlug, placeSlug, placeName, stateName, linkLabel ...
    newPlaces.push({
      kind: e.kind, stateSlug: e.stateSlug, placeSlug: e.placeSlug, placeName: e.placeName, stateName: e.stateName,
      linkLabel: e.linkLabel, title: e.title, dek: e.dek, heroImage: e.heroImage, gallery: e.gallery,
      paragraphs: e.paragraphs, ...(cta || {}),
    });
    stats[p.kind === "city" ? "newCity" : "newCounty"]++;
  } else {
    newGuides.push({
      stateSlug: p.stateSlug, visitSlug: "visit-" + base, linkLabel: /^visit\b/i.test(p.placeName) ? p.placeName : `Visit ${p.placeName}`,
      placeName: p.placeName, stateName: p.stateName, title: common.title, dek, heroImage: common.heroImage,
      gallery: common.gallery, paragraphs: common.paragraphs, ...(cta || {}),
    });
    stats.newGuide++;
  }
}

const file = `import type { FallPlace } from "./fall2026Places";
import type { VisitGuide } from "./visitGuides";

/** Generated from the "Locations Data" archive (newest issue wins). Do not edit by hand. */
export type LocationOverride = {
  title?: string;
  dek?: string;
  heroImage?: string;
  gallery?: string[];
  paragraphs?: string[];
  ctaUrl?: string;
  ctaLabel?: string;
};

export const LOCATIONS_NEW_PLACES: FallPlace[] = ${JSON.stringify(newPlaces, null, 2)};

export const LOCATIONS_NEW_GUIDES: VisitGuide[] = ${JSON.stringify(newGuides, null, 2)};

/** key: \`\${stateSlug}/\${kind}/\${placeSlug}\` */
export const LOCATIONS_PLACE_OVERRIDES: Record<string, LocationOverride> = ${JSON.stringify(placeOv, null, 2)};

/** key: \`\${stateSlug}/\${visitSlug}\` */
export const LOCATIONS_GUIDE_OVERRIDES: Record<string, LocationOverride> = ${JSON.stringify(guideOv, null, 2)};
`;
fs.writeFileSync("src/data/destinations/locationsData.ts", file);
fs.writeFileSync(path.join(OUT, "gen-report.txt"), report.join("\n"));
console.log(stats, "report lines", report.length);
