/**
 * Build major city destination pages from Wikipedia / Wikivoyage + Wikimedia images.
 * Run: node scripts/build-major-destinations.mjs
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";

const ROOT = process.cwd();
const PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp-major-destinations-plan.json"), "utf8"));
const OUT_IMG = path.join(ROOT, "public", "destinations", "major-destinations-web");
const OUT_TS = path.join(ROOT, "src", "data", "destinations", "majorDestinationsPlaces.ts");
const MANIFEST = path.join(OUT_IMG, "manifest.json");
const UA = "FTMAGDestinationBot/1.0 (foodandtravelmagazine.com; editorial research)";

fs.mkdirSync(OUT_IMG, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA } });
  if (!res.ok) return null;
  return res.json();
}

async function wikiSummary(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  return getJson(url);
}

async function voySummary(title) {
  const url = `https://en.wikivoyage.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/,.+$/, "").trim())}`;
  const a = await getJson(url);
  if (a && a.type !== "disambiguation" && a.extract) return a;
  const url2 = `https://en.wikivoyage.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  return getJson(url2);
}

async function voySections(title) {
  const candidates = [title.replace(/,.+$/, "").trim(), title, title.split(",")[0]];
  for (const t of candidates) {
    const url = `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=wikitext&format=json&origin=*`;
    const data = await getJson(url);
    const wt = data?.parse?.wikitext?.["*"];
    if (wt && wt.length > 200) return wt;
  }
  return "";
}

function sectionBullets(wikitext, heading) {
  if (!wikitext) return [];
  const re = new RegExp(`==\\s*${heading}\\s*==([\\s\\S]*?)(?=\\n==\\s*[^=]|$)`, "i");
  const m = wikitext.match(re);
  if (!m) return [];
  const body = m[1];
  const items = [];
  const bulletRe = /^\*\s*'''?\[?\[?([^\]|\n']+)(?:\|[^\]]*)?\]?\]?'''?[^\n]*/gm;
  let hit;
  while ((hit = bulletRe.exec(body)) && items.length < 8) {
    const name = hit[1].replace(/_/g, " ").trim();
    const rest = hit[0]
      .replace(/^\*\s*/, "")
      .replace(/\[\[([^|\]]+)\|?[^\]]*\]\]/g, "$1")
      .replace(/'''?/g, "")
      .replace(/\{\{[^}]+\}\}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (name.length > 2) items.push({ name, blurb: rest.slice(0, 220) });
  }
  // plain * '''Name''' lines fallback
  if (!items.length) {
    for (const line of body.split("\n")) {
      if (!line.trim().startsWith("*")) continue;
      const cleaned = line
        .replace(/^\*\s*/, "")
        .replace(/\[\[([^|\]]+)\|?[^\]]*\]\]/g, "$1")
        .replace(/'''?/g, "")
        .replace(/\{\{[^}]+\}\}/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (cleaned.length > 20) items.push({ name: cleaned.split(/[–—:-]/)[0].trim(), blurb: cleaned.slice(0, 220) });
      if (items.length >= 6) break;
    }
  }
  return items;
}

async function wikiMediaList(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(title)}`;
  return getJson(url);
}

function stripHtml(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanSentences(text) {
  return stripHtml(text)
    .replace(/\[[\d\s,]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(text) {
  const parts = cleanSentences(text).match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [];
  return parts.map((p) => p.trim()).filter((p) => p.length > 40);
}

function rewriteTravelVoice(sentence, placeName, stateName) {
  let s = sentence
    .replace(/\bAs of the \d{4} census[^.]*\./gi, "")
    .replace(/\bThe population of[^.]*\./gi, "")
    .replace(/\bAccording to the[^.]*census[^.]*\./gi, "")
    .replace(/\bIt is the county seat of[^.]*\./gi, (m) => m)
    .replace(/\bU\.S\. Census Bureau[^.]*\./gi, "")
    .trim();
  if (!s) return "";
  // Soften encyclopedic openings
  s = s.replace(/^The (city|town|village|borough|municipality) of /i, "");
  if (/^is a /i.test(s)) s = `${placeName}, ${stateName}, ${s}`;
  return s;
}

function buildParagraphs(place, wiki, voy, voyText) {
  const { placeName, stateName } = place;
  const paras = [];
  const wikiExtract = cleanSentences(wiki?.extract || "");
  const voyExtract = cleanSentences(voy?.extract || "");
  const see = sectionBullets(voyText, "See");
  const doItems = sectionBullets(voyText, "Do");
  const eat = sectionBullets(voyText, "Eat");
  const drink = sectionBullets(voyText, "Drink");

  paras.push(
    `${placeName}, ${stateName}, is the kind of destination that rewards travelers who care as much about dinner as they do about the view. Come for the setting—then stay for the way the town fills in the hours between attractions with markets, neighborhood walks, and tables that taste unmistakably local.`,
  );

  const factual = [];
  for (const sent of splitSentences(wikiExtract || voyExtract).slice(0, 8)) {
    const r = rewriteTravelVoice(sent, placeName, stateName);
    if (r && r.length > 50 && !/population was|census|incorporated on|as of the/i.test(r)) factual.push(r);
  }
  if (factual.length) paras.push(factual.slice(0, 3).join(" "));

  if (see.length || doItems.length) {
    const names = [...see, ...doItems].slice(0, 5).map((x) => x.name);
    const detail = [...see, ...doItems]
      .slice(0, 3)
      .map((x) => x.blurb)
      .filter((b) => b && b.length > 30)
      .join(" ");
    paras.push(
      `Popular tourist attractions set the itinerary’s spine${names.length ? `—among them ${names.join(", ")}` : ""}. ${
        detail ||
        `Give yourself time to move between museums, parks, historic streets, and overlooks without rushing; the best days in ${placeName} leave room for an unplanned stop when something interesting appears.`
      }`,
    );
  } else {
    paras.push(
      `Popular tourist attractions around ${placeName} repay unhurried wandering: historic streets and landmarks, parks and overlooks, museums that tell the local story, and scenic stretches that reset the tempo of a trip. Pair one signature sight with a long walk and the town starts to feel less like a checklist and more like a place with a pulse.`,
    );
  }

  if (eat.length || drink.length) {
    const foodNames = [...eat, ...drink].slice(0, 5).map((x) => x.name);
    const foodDetail = [...eat, ...drink]
      .slice(0, 3)
      .map((x) => x.blurb)
      .filter((b) => b && b.length > 30)
      .join(" ");
    paras.push(
      `When it is time to eat, ${placeName} makes the case for following your appetite. Restaurants and notable stops${
        foodNames.length ? ` such as ${foodNames.join(", ")}` : ""
      } anchor a dining scene that ranges from casual counters to polished rooms. ${
        foodDetail ||
        `Ask what is seasonal, reserve ahead on busy weekends, and leave room for a bakery find or a late dessert.`
      }`,
    );
  } else {
    paras.push(
      `Restaurants in ${placeName} are part of the sightseeing. Look for rooms that cook with a sense of place—regional classics, farm-driven plates, waterfront seafood, smoke and spice, bakeries worth a morning detour—and for chefs who treat hospitality as seriously as technique. A great meal here is not a break from the itinerary; it is one of the reasons to come.`,
    );
  }

  if (voyExtract && voyExtract.length > 80) {
    const extra = splitSentences(voyExtract).slice(0, 2).join(" ");
    if (extra && !paras.some((p) => p.includes(extra.slice(0, 40)))) paras.push(extra);
  }

  paras.push(
    `Other points of interest fill the edges of a perfect day: independent shops, galleries, coffee counters, evening music, and quiet corners where the light is better after five than at noon. Base yourself where you can walk to dinner when possible, then use short drives for parks, viewpoints, and countryside beyond downtown.`,
  );

  paras.push(
    `However you arrange the hours, keep the plan elegant and a little unfinished. ${placeName} is at its best when you see the headline attractions, eat well, and still have time to discover one more street, one more table, one more reason to return to ${stateName}.`,
  );

  let words = paras.join(" ").split(/\s+/).length;
  if (words < 420) {
    paras.splice(
      2,
      0,
      `Travelers who linger notice how ${placeName} changes with the clock: mornings for coffee and soft light on brick or water, afternoons for attractions and open air, evenings for restaurants that turn a good trip into a memorable one. Build buffers between stops. The town will use them.`,
    );
  }

  return paras.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function inferDek(paragraphs) {
  const body = paragraphs.find((p) => p.length > 80) || paragraphs[0] || "";
  return body.length > 160 ? `${body.slice(0, 157).replace(/\s+\S*$/, "")}…` : body;
}

function inferTitle(place) {
  return `${place.placeName}, ${place.stateName}: A Traveler’s Guide`;
}

function guessCta(place) {
  return {};
}

function absolutizeMediaUrl(src) {
  if (!src) return null;
  let u = String(src).split("?")[0].trim();
  if (u.startsWith("//")) u = `https:${u}`;
  if (!/^https?:\/\//i.test(u)) return null;
  u = u.replace(/\/\d+px-/, "/1280px-");
  return u;
}

async function collectImageUrls(place, wiki) {
  const urls = [];
  const push = (src) => {
    const u = absolutizeMediaUrl(src);
    if (u) urls.push(u);
  };
  if (wiki?.originalimage?.source) push(wiki.originalimage.source);
  if (wiki?.thumbnail?.source) push(wiki.thumbnail.source);
  const media = await wikiMediaList(place.wikiTitle);
  const items = media?.items || [];
  for (const item of items) {
    if (item.type && item.type !== "image") continue;
    const src =
      item.original?.source ||
      item.thumbnail?.source ||
      item.srcset?.[item.srcset.length - 1]?.src ||
      null;
    if (!src) continue;
    if (/svg|gif|ogg|webm|tiff?/i.test(src)) continue;
    if (/icon|logo|coat_of_arms|flag|map_of|locator|seal_of/i.test(src)) continue;
    push(src);
    if (urls.length >= 12) break;
  }
  // Commons search fallback
  if (urls.length < 3) {
    const q = encodeURIComponent(`${place.placeName} ${place.stateName}`);
    const search = await getJson(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${q}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json&origin=*`,
    );
    const pages = search?.query?.pages || {};
    for (const p of Object.values(pages)) {
      const info = p.imageinfo?.[0];
      if (!info?.url) continue;
      if (!/^image\//i.test(info.mime || "")) continue;
      if ((info.size || 0) < 40000) continue;
      push(info.thumburl || info.url);
    }
  }
  // Unsplash Source-style fallback via images.unsplash collection search is blocked;
  // use Wikimedia FilePath from pageimage if still empty.
  if (urls.length < 2 && wiki?.thumbnail?.source) push(wiki.thumbnail.source);
  return [...new Set(urls)].slice(0, 10);
}

async function downloadAndOptimize(place, urls) {
  const dir = path.join(OUT_IMG, place.placeSlug);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    if (/\.jpe?g$/i.test(f)) fs.unlinkSync(path.join(dir, f));
  }
  const written = [];
  let i = 0;
  for (const url of urls) {
    if (written.length >= 6) break;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 20000) continue;
      const name = `${String(i + 1).padStart(2, "0")}-image.jpg`;
      const dest = path.join(dir, name);
      await sharp(buf, { failOn: "none", limitInputPixels: false })
        .rotate()
        .resize({ width: 1920, height: 1440, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 78, mozjpeg: true })
        .toFile(dest);
      const st = fs.statSync(dest);
      if (st.size < 12000) {
        fs.unlinkSync(dest);
        continue;
      }
      written.push(`/destinations/major-destinations-web/${place.placeSlug}/${name}`);
      i += 1;
      console.log(" ", place.placeSlug, name, `${Math.round(st.size / 1024)}KB`);
    } catch (e) {
      console.warn("  skip image", place.placeSlug, String(e.message || e).slice(0, 80));
    }
  }
  return written;
}

const places = [];
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

for (const place of PLAN.create) {
  console.log("→", place.placeName, place.stateName);
  await sleep(120);
  let wiki = await wikiSummary(place.wikiTitle);
  if (!wiki || wiki.type === "disambiguation" || wiki.title === "Not found.") {
    wiki = await wikiSummary(`${place.placeName}, ${place.stateName}`);
  }
  await sleep(80);
  const voy = await voySummary(place.wikiTitle);
  await sleep(80);
  const voyText = await voySections(place.wikiTitle);
  const paragraphs = buildParagraphs(place, wiki, voy, voyText);
  const imageUrls = await collectImageUrls(place, wiki);
  await sleep(80);
  const images = await downloadAndOptimize(place, imageUrls);
  manifest[place.placeSlug] = images;
  const cta = guessCta(place);
  places.push({
    kind: "city",
    stateSlug: place.stateSlug,
    placeSlug: place.placeSlug,
    placeName: place.placeName,
    stateName: place.stateName,
    linkLabel: place.placeName,
    title: inferTitle(place),
    dek: inferDek(paragraphs),
    heroImage: images[0] || "",
    gallery: images.slice(1),
    paragraphs,
    ...cta,
  });
  console.log("  paras", paragraphs.length, "words", paragraphs.join(" ").split(/\s+/).length, "imgs", images.length);
}

fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));

const lines = [];
lines.push(`import type { FallPlace } from "./fall2026Places";`);
lines.push(``);
lines.push(`/** Major Top Destinations city pages (generated travel features + Wikimedia images). */`);
lines.push(`export const MAJOR_DESTINATIONS_PLACES: FallPlace[] = [`);
for (const g of places) {
  lines.push(`  {`);
  lines.push(`    kind: ${JSON.stringify(g.kind)},`);
  lines.push(`    stateSlug: ${JSON.stringify(g.stateSlug)},`);
  lines.push(`    placeSlug: ${JSON.stringify(g.placeSlug)},`);
  lines.push(`    placeName: ${JSON.stringify(g.placeName)},`);
  lines.push(`    stateName: ${JSON.stringify(g.stateName)},`);
  lines.push(`    linkLabel: ${JSON.stringify(g.linkLabel)},`);
  lines.push(`    title: ${JSON.stringify(g.title)},`);
  lines.push(`    dek: ${JSON.stringify(g.dek)},`);
  lines.push(`    heroImage: ${JSON.stringify(g.heroImage)},`);
  lines.push(`    gallery: ${JSON.stringify(g.gallery)},`);
  lines.push(`    paragraphs: [`);
  for (const p of g.paragraphs) lines.push(`      ${JSON.stringify(p)},`);
  lines.push(`    ],`);
  if (g.ctaUrl) {
    lines.push(`    ctaUrl: ${JSON.stringify(g.ctaUrl)},`);
    lines.push(`    ctaLabel: ${JSON.stringify(g.ctaLabel)},`);
  }
  lines.push(`  },`);
}
lines.push(`];`);
lines.push(``);
fs.writeFileSync(OUT_TS, lines.join("\n"), "utf8");
console.log("Wrote", places.length, "places to", OUT_TS);
