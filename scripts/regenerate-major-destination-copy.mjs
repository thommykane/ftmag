/**
 * Regenerate travel copy for major destinations using Wikipedia + Wikivoyage.
 * Keeps existing images from manifest.json.
 * Run: node scripts/regenerate-major-destination-copy.mjs
 */
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp-major-destinations-plan.json"), "utf8"));
const MANIFEST = JSON.parse(
  fs.readFileSync(path.join(ROOT, "public/destinations/major-destinations-web/manifest.json"), "utf8"),
);
const OUT_TS = path.join(ROOT, "src/data/destinations/majorDestinationsPlaces.ts");
const UA = "FTMAGDestinationBot/1.0 (foodandtravelmagazine.com; editorial research)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  try {
    const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function clean(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[\d\s,]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text) {
  return (clean(text).match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [])
    .map((p) => p.trim())
    .filter((p) => p.length > 45)
    .filter((p) => !/census|population was|incorporated on|as of the \d{4}|metro(politan)? area|combined statistical/i.test(p));
}

function sectionBullets(wikitext, heading) {
  if (!wikitext) return [];
  const re = new RegExp(`==\\s*${heading}\\s*==([\\s\\S]*?)(?=\\n==\\s*[^=]|$)`, "i");
  const m = wikitext.match(re);
  if (!m) return [];
  const items = [];
  for (const line of m[1].split("\n")) {
    if (!line.trim().startsWith("*")) continue;
    const cleaned = line
      .replace(/^\*\s*/, "")
      .replace(/\[\[([^|\]]+)\|?[^\]]*\]\]/g, "$1")
      .replace(/'''?/g, "")
      .replace(/\{\{[^}]+\}\}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length < 18) continue;
    const name = cleaned.split(/[–—:-]/)[0].trim();
    items.push({ name, blurb: cleaned.slice(0, 240) });
    if (items.length >= 7) break;
  }
  return items;
}

const OPENERS = [
  (n, s) =>
    `In ${n}, ${s}, the best days rarely hurry. Travelers who arrive hungry for both landscape and flavor find a town that measures time in meals, walks, and the soft pause between attractions—an itinerary that feels curated without feeling staged.`,
  (n, s) =>
    `${n} does not need to shout to be remembered. Nestled in ${s}, this is a destination for visitors who collect specific pleasures: a signature viewpoint, a table with a point of view, and streets that reveal themselves one block at a time.`,
  (n, s) =>
    `Come to ${n}, ${s}, for the postcard—and stay for everything the postcard leaves out. Beyond the first overlook or landmark is a living town of markets, neighborhood restaurants, and small discoveries that turn a stopover into a story.`,
  (n, s) =>
    `A trip to ${n} is best approached like a tasting menu: a few deliberate courses, room to breathe, and one unexpected delight. In ${s}, that rhythm feels natural—beautiful settings, hospitable tables, and attractions that invite a second look.`,
  (n, s) =>
    `${n}, ${s}, rewards the traveler who plans lightly and notices carefully. The headline sights matter, of course, but so do the side streets, the late afternoon light, and the restaurants where the region’s character shows up on the plate.`,
];

function buildParagraphs(place, wiki, voyText, voyExtract) {
  const { placeName: n, stateName: s } = place;
  const paras = [];
  const opener = OPENERS[Math.abs([...place.placeSlug].reduce((a, c) => a + c.charCodeAt(0), 0)) % OPENERS.length];
  paras.push(opener(n, s));

  const facts = sentences(wiki?.extract || voyExtract).slice(0, 4);
  if (facts.length) {
    paras.push(
      `Context helps the visit land. ${facts.join(" ")} That background is useful, but the real pleasure is experiencing how those layers show up in today’s streets, kitchens, and gathering places.`,
    );
  } else {
    paras.push(
      `${n} sits in a stretch of ${s} that has long drawn people for its setting and its sense of place. Visitors still come for that combination—beauty you can photograph, and character you can taste.`,
    );
  }

  const see = sectionBullets(voyText, "See");
  const doItems = sectionBullets(voyText, "Do");
  const eat = sectionBullets(voyText, "Eat");
  const drink = sectionBullets(voyText, "Drink");

  if (see.length || doItems.length) {
    const picks = [...see, ...doItems].slice(0, 6);
    const named = picks.map((p) => p.name).join(", ");
    const detail = picks
      .slice(0, 3)
      .map((p) => p.blurb)
      .join(" ");
    paras.push(
      `Popular tourist attractions give the trip its architecture. In and around ${n}, standouts include ${named}. ${detail} Move between them without rushing; the spaces in between—plazas, paths, waterfronts, campus greens—are often where ${n} feels most itself.`,
    );
  } else {
    paras.push(
      `Popular tourist attractions in ${n} repay a slow circuit: historic districts and landmarks, museums and cultural centers, parks and scenic overlooks, and waterfront or trail systems that reset the pace of the day. Choose one signature stop for the morning and leave the afternoon flexible—local recommendations tend to surface once you are already out walking.`,
    );
  }

  paras.push(
    `Points of interest beyond the obvious deepen the picture. Look for public art, neighborhood storefronts, heritage homes, markets, and short scenic drives that frame ${n} against the wider ${s} landscape. These are the details that make a destination feel personal rather than interchangeable.`,
  );

  if (eat.length || drink.length) {
    const picks = [...eat, ...drink].slice(0, 6);
    paras.push(
      `Restaurants are not a sidebar here—they are part of the sightseeing. Notable names and rooms worth seeking include ${picks
        .map((p) => p.name)
        .join(", ")}. ${picks
        .slice(0, 3)
        .map((p) => p.blurb)
        .join(" ")} Ask what is seasonal, reserve on busy nights, and treat a long lunch as a legitimate way to understand the town.`,
    );
  } else {
    paras.push(
      `Restaurants in ${n} tell the regional story as clearly as any museum label. Seek out kitchens cooking with a sense of place—farm plates and bakery counters, seafood or smokehouse classics, chef-driven rooms, and casual spots packed with locals. Follow the busy tables, ask for the house specialty, and leave room for dessert; hospitality is one of this town’s quiet luxuries.`,
    );
  }

  paras.push(
    `Build an elegant day: coffee and soft morning light, a major attraction before the crowds thicken, an unhurried meal, then shops, galleries, or a viewpoint that looks better near sunset. Evenings are for another restaurant reservation or a simple stroll when the streets exhale. That cadence—see, taste, linger—is how ${n} becomes memorable.`,
  );

  paras.push(
    `However long you stay, keep one hour unscheduled. ${n} is at its best when you collect the headline attractions, eat well, and still have time for one more street, one more table, and one more reason to return to ${s}.`,
  );

  let words = paras.join(" ").split(/\s+/).length;
  if (words < 480) {
    paras.splice(
      3,
      0,
      `Practical rhythm helps. Downtown is often the easiest base for dining and evening walks, while parks, overlooks, and countryside ask for a short drive or local tour. Check hours for museums and attractions outside peak season, and make dinner reservations on weekends. With comfortable shoes and a curious appetite, ${n} delivers the kind of trip worth writing home about.`,
    );
  }
  return paras.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function dek(paragraphs) {
  const body = paragraphs.find((p) => p.length > 90) || paragraphs[0] || "";
  return body.length > 160 ? `${body.slice(0, 157).replace(/\s+\S*$/, "")}…` : body;
}

const places = [];
for (const place of PLAN.create) {
  process.stdout.write(`→ ${place.placeSlug} `);
  await sleep(180);
  let wiki = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(place.wikiTitle)}`);
  if (!wiki?.extract) {
    wiki = await getJson(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(`${place.placeName}, ${place.stateName}`)}`,
    );
  }
  await sleep(120);
  const voy = await getJson(
    `https://en.wikivoyage.org/api/rest_v1/page/summary/${encodeURIComponent(place.placeName)}`,
  );
  await sleep(120);
  let voyText = "";
  for (const t of [place.placeName, place.wikiTitle]) {
    const data = await getJson(
      `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=wikitext&format=json&origin=*`,
    );
    if (data?.parse?.wikitext?.["*"]) {
      voyText = data.parse.wikitext["*"];
      break;
    }
  }
  const paragraphs = buildParagraphs(place, wiki, voyText, voy?.extract || "");
  const images = MANIFEST[place.placeSlug] || [];
  places.push({
    kind: "city",
    stateSlug: place.stateSlug,
    placeSlug: place.placeSlug,
    placeName: place.placeName,
    stateName: place.stateName,
    linkLabel: place.placeName,
    title: `${place.placeName}, ${place.stateName}: A Traveler’s Guide`,
    dek: dek(paragraphs),
    heroImage: images[0] || "",
    gallery: images.slice(1),
    paragraphs,
  });
  console.log(`words ${paragraphs.join(" ").split(/\s+/).length} imgs ${images.length}`);
}

const lines = [];
lines.push(`import type { FallPlace } from "./fall2026Places";`);
lines.push(``);
lines.push(`/** Major Top Destinations city pages (travel features + Wikimedia images). */`);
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
  lines.push(`  },`);
}
lines.push(`];`);
lines.push(``);
fs.writeFileSync(OUT_TS, lines.join("\n"), "utf8");
console.log("Wrote", places.length, "places");
