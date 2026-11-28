/**
 * Merge resolved chunk classifications into per-place entities, newest issue wins.
 * Output: .tmp-locations/places.json and .tmp-locations/match-report.txt
 */
import fs from "fs";
import path from "path";
import { STATES, slugify, normTokens, normKey } from "./states.mjs";
import { docxText } from "./docx.mjs";

const OUT = ".tmp-locations";
const inv = JSON.parse(fs.readFileSync(path.join(OUT, "inventory.json"), "utf8"));
const invById = Object.fromEntries(inv.map((i) => [i.id, i]));
const existing = JSON.parse(fs.readFileSync(path.join(OUT, "existing.json"), "utf8"));
const overridesFile = path.join(OUT, "manual-overrides.json");
const manual = fs.existsSync(overridesFile) ? JSON.parse(fs.readFileSync(overridesFile, "utf8")) : {};

const resolved = [];
for (const f of fs.readdirSync(path.join(OUT, "resolved")).filter((x) => /^chunk-\d+\.json$/.test(x)).sort()) {
  resolved.push(...JSON.parse(fs.readFileSync(path.join(OUT, "resolved", f), "utf8")));
}
console.log("resolved rows", resolved.length);

const BAD_CAT = new Set(["person-or-chef", "internal", "other"]);
const rows = [];
for (const r0 of resolved) {
  const r = { ...r0, ...(manual[r0.id] || {}) };
  const i = invById[r.id];
  if (!i) continue;
  if (!r.include || BAD_CAT.has(r.category) || r.kind === "none" || !r.placeName) continue;
  const abbr = (r.stateAbbr || "").toUpperCase();
  if (!STATES[abbr]) continue;
  rows.push({ ...r, stateAbbr: abbr, rank: i.rank, issue: i.issue, folderPath: i.path, folder: i.folder });
}
console.log("usable rows", rows.length);

// group
const groups = new Map();
for (const r of rows) {
  const CANON = { "FL:st petersburg clearwater": "FL:st pete clearwater", "DE:rehoboth beach dewey beach": "DE:rehoboth dewey beach", "MD:hagerstown washington": "MD:hagerstown", "NC:kinston lenoir": "NC:kinston", "PA:chester": "PA:brandywine valley" };
  let key = r.stateAbbr + ":" + normKey(r.placeName);
  key = CANON[key] || key;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(r);
}

const IMG_OK = (x) => !/full page ad|social media|videos|\\ads?\\|logo|tearsheet|tear sheet/i.test(x.rel);

const places = [];
const report = [];
for (const [key, list] of groups) {
  list.sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
  const [abbr] = key.split(":");
  const [stateSlug, stateName] = STATES[abbr];
  const newestWithArticle = list.find((r) => r.hasArticle && r.bestDoc);
  const lead = newestWithArticle || list[0];
  const imgSources = list
    .map((r) => ({ id: r.id, issue: r.issue, rank: r.rank, n: invById[r.id].images.filter(IMG_OK).length }))
    .filter((x) => x.n > 0);
  const website = (list.find((r) => r.websiteUrl) || {}).websiteUrl || "";
  const org = (list.find((r) => r.orgName) || {}).orgName || "";
  const baseTokens = normTokens(lead.placeName);

  // find existing match (same state)
  const cands = existing.filter((e) => e.stateSlug === stateSlug);
  let match = cands.filter((e) => normKey(e.name) === normKey(lead.placeName));
  let partial = [];
  if (!match.length) {
    partial = cands.filter((e) => {
      const t = normTokens(e.name);
      if (!t.length || !baseTokens.length) return false;
      const A = new Set(t), B = new Set(baseTokens);
      const sub = (X, Y) => [...X].every((x) => Y.has(x));
      return (sub(A, B) || sub(B, A)) && Math.min(A.size, B.size) >= 1 && !(A.size === 1 && B.size === 1 && false);
    });
  }
  // prefer non-major existing entries when several
  const pick = (arr) => arr.find((e) => !e.file.startsWith("major")) || arr[0];
  const ALIAS = {
    "WI:north shore": "wisconsin/city/north-shore",
    "LA:river parishes": "louisiana/county/river-parishes",
    "PA:chester": "pennsylvania/guide/visit-brandywine-valley",
    "FL:st petersburg clearwater": "florida/guide/visit-st-pete",
  };
  if (!match.length && ALIAS[key]) {
    const [s, k, sl] = ALIAS[key].split("/");
    match = existing.filter((e) => e.stateSlug === s && e.kind === k && e.slug === sl);
  }
  const NOT_SAME = new Set(["MI:tawas bay", "TN:tennessee river"]);
  if (!match.length && partial.length && !NOT_SAME.has(key)) {
    const acc = partial.filter((e) => {
      const t = normTokens(e.name);
      return t[0] === baseTokens[0] && t.every((x) => baseTokens.includes(x));
    });
    if (acc.length) { match = acc; report.push(`ACCEPTED-PARTIAL ${key} "${lead.placeName}" -> ${pick(acc).kind}:${pick(acc).slug}`); }
  }
  const chosen = match.length ? pick(match) : null;
  places.push({
    key, stateAbbr: abbr, stateSlug, stateName,
    kind: lead.kind, placeName: lead.placeName, orgName: org, websiteUrl: website,
    category: lead.category,
    lead: { id: lead.id, issue: lead.issue, rank: lead.rank },
    article: newestWithArticle ? { id: newestWithArticle.id, issue: newestWithArticle.issue, bestDoc: newestWithArticle.bestDoc, titleLine: newestWithArticle.titleLine, dekLine: newestWithArticle.dekLine, skipLines: newestWithArticle.skipLines || [], bodyStartsAfterLine: newestWithArticle.bodyStartsAfterLine || "", folderPath: newestWithArticle.folderPath } : null,
    imageSources: imgSources,
    contributors: list.map((r) => ({ id: r.id, issue: r.issue, folder: r.folder, kind: r.kind, hasArticle: r.hasArticle })),
    existing: chosen,
    partialExisting: chosen ? [] : partial,
  });
  if (!chosen && partial.length) report.push(`PARTIAL ${key} "${lead.placeName}" (${lead.kind}) ~ ${partial.map((p) => `${p.file.slice(0, 6)}:${p.kind}:${p.slug}`).join(", ")}`);
}
{
  const byEx = new Map();
  for (const p of places) if (p.existing) {
    const k = p.existing.stateSlug + "/" + p.existing.kind + "/" + p.existing.slug;
    byEx.set(k, [...(byEx.get(k) || []), p.key]);
  }
  for (const [k, v] of byEx) if (v.length > 1) report.push(`DUP-EXISTING ${k} <- ${v.join(" + ")}`);
}
fs.writeFileSync(path.join(OUT, "places.json"), JSON.stringify(places, null, 1));
fs.writeFileSync(path.join(OUT, "match-report.txt"), report.join("\n"));
console.log("entities", places.length, "matchedExisting", places.filter((p) => p.existing).length,
  "new", places.filter((p) => !p.existing).length, "partialFlags", report.length);
