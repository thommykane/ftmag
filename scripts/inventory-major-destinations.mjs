import fs from "fs";
import path from "path";

const root = path.join(process.cwd(), "src/data/destinations");
const files = [
  "fall2026Places.ts",
  "fallWinter2025Places.ts",
  "springSummer2025Places.ts",
  "summer2026Guides.ts",
  "spring2026Guides.ts",
];

const existing = [];
for (const f of files) {
  const t = fs.readFileSync(path.join(root, f), "utf8");
  const blocks = t.split(/\{\s*\n/);
  for (const b of blocks) {
    const slug = (b.match(/(?:placeSlug|visitSlug):\s*"([^"]+)"/) || [])[1];
    const name = (b.match(/placeName:\s*"([^"]+)"/) || [])[1];
    const state = (b.match(/stateSlug:\s*"([^"]+)"/) || [])[1];
    if (slug && name && state) existing.push({ slug, name, state, file: f });
  }
}

const STATE = {
  AK: ["alaska", "Alaska"],
  AL: ["alabama", "Alabama"],
  AR: ["arkansas", "Arkansas"],
  AZ: ["arizona", "Arizona"],
  CA: ["california", "California"],
  CO: ["colorado", "Colorado"],
  CT: ["connecticut", "Connecticut"],
  DE: ["delaware", "Delaware"],
  FL: ["florida", "Florida"],
  GA: ["georgia", "Georgia"],
  IA: ["iowa", "Iowa"],
  ID: ["idaho", "Idaho"],
  IL: ["illinois", "Illinois"],
  IN: ["indiana", "Indiana"],
  KS: ["kansas", "Kansas"],
  KY: ["kentucky", "Kentucky"],
  LA: ["louisiana", "Louisiana"],
  MA: ["massachusetts", "Massachusetts"],
  MD: ["maryland", "Maryland"],
  ME: ["maine", "Maine"],
  MI: ["michigan", "Michigan"],
  MN: ["minnesota", "Minnesota"],
  MO: ["missouri", "Missouri"],
  MS: ["mississippi", "Mississippi"],
  MT: ["montana", "Montana"],
  NC: ["north-carolina", "North Carolina"],
  ND: ["north-dakota", "North Dakota"],
  NE: ["nebraska", "Nebraska"],
  NJ: ["new-jersey", "New Jersey"],
  NM: ["new-mexico", "New Mexico"],
  NV: ["nevada", "Nevada"],
  NY: ["new-york", "New York"],
  OH: ["ohio", "Ohio"],
  OR: ["oregon", "Oregon"],
  PA: ["pennsylvania", "Pennsylvania"],
  RI: ["rhode-island", "Rhode Island"],
  SC: ["south-carolina", "South Carolina"],
  SD: ["south-dakota", "South Dakota"],
  TN: ["tennessee", "Tennessee"],
  TX: ["texas", "Texas"],
  UT: ["utah", "Utah"],
  VA: ["virginia", "Virginia"],
  WA: ["washington", "Washington"],
  WI: ["wisconsin", "Wisconsin"],
  WV: ["west-virginia", "West Virginia"],
  WY: ["wyoming", "Wyoming"],
};

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** [placeName, stateAbbr, optional wikiTitle] */
const REQUESTED = [
  ["Skagway", "AK"],
  ["Auburn", "AL"],
  ["Mobile", "AL"],
  ["Fort Smith", "AR"],
  ["Little Rock", "AR"],
  ["Siloam Springs", "AR"],
  ["Bisbee", "AZ"],
  ["Page", "AZ"],
  ["Sierra Vista", "AZ"],
  ["Surprise", "AZ"],
  ["Tempe", "AZ"],
  ["Anaheim", "CA"],
  ["Bakersfield", "CA"],
  ["Borrego Springs", "CA"],
  ["Costa Mesa", "CA"],
  ["Fairfield", "CA"],
  ["Fresno", "CA"],
  ["Gilroy", "CA"],
  ["Lake Tahoe", "CA"],
  ["Lodi", "CA"],
  ["Oxnard", "CA"],
  ["Torrance", "CA"],
  ["Ventura", "CA"],
  ["Alamosa", "CO"],
  ["Bridgeport", "CT"],
  ["Bethany Beach", "DE", "Bethany Beach, Delaware"],
  ["Dewey Beach", "DE"],
  ["Rehoboth Beach", "DE"],
  ["Lake Wales", "FL"],
  ["Miami", "FL"],
  ["Ocala", "FL"],
  ["St. Petersburg", "FL", "St. Petersburg, Florida"],
  ["West Palm Beach", "FL"],
  ["Alpharetta", "GA"],
  ["Augusta", "GA", "Augusta, Georgia"],
  ["Blairsville", "GA"],
  ["Carrollton", "GA", "Carrollton, Georgia"],
  ["Cherokee", "GA", "Cherokee County, Georgia"],
  ["Columbus", "GA", "Columbus, Georgia"],
  ["Dalton", "GA", "Dalton, Georgia"],
  ["Dawson", "GA", "Dawson, Georgia"],
  ["Dublin", "GA", "Dublin, Georgia"],
  ["Eatonton", "GA"],
  ["Helen", "GA", "Helen, Georgia"],
  ["LaGrange", "GA", "LaGrange, Georgia"],
  ["Macon", "GA", "Macon, Georgia"],
  ["Peachtree City", "GA"],
  ["Tifton", "GA"],
  ["Amana", "IA", "Amana Colonies"],
  ["Pella", "IA"],
  ["McCall", "ID"],
  ["Canton", "IL", "Canton, Illinois"],
  ["Carbondale", "IL"],
  ["DeKalb", "IL"],
  ["Elgin", "IL"],
  ["Galesburg", "IL"],
  ["Springfield", "IL", "Springfield, Illinois"],
  ["French Lick", "IN"],
  ["Dodge City", "KS"],
  ["Lawrence", "KS", "Lawrence, Kansas"],
  ["Manhattan", "KS", "Manhattan, Kansas"],
  ["Bowling Green", "KY", "Bowling Green, Kentucky"],
  ["Cadiz", "KY"],
  ["Cave City", "KY"],
  ["Alexandria", "LA", "Alexandria, Louisiana"],
  ["Baton Rouge", "LA"],
  ["Lafayette", "LA", "Lafayette, Louisiana"],
  ["Natchitoches", "LA"],
  ["Shreveport", "LA", "Shreveport, Louisiana"],
  ["Concord", "MA", "Concord, Massachusetts"],
  ["Martha's Vineyard", "MA"],
  ["New Bedford", "MA"],
  ["Provincetown", "MA"],
  ["Yarmouth", "MA", "Yarmouth, Massachusetts"],
  ["Cambridge", "MD", "Cambridge, Maryland"],
  ["Hagerstown", "MD"],
  ["Kennebunkport", "ME"],
  ["Alpena", "MI"],
  ["Ann Arbor", "MI"],
  ["Bay City", "MI"],
  ["Big Rapids", "MI"],
  ["Coldwater", "MI"],
  ["East Tawas", "MI"],
  ["Manistee", "MI"],
  ["Saugatuck", "MI"],
  ["Austin", "MN", "Austin, Minnesota"],
  ["Owatonna", "MN"],
  ["Park Rapids", "MN"],
  ["Red Wing", "MN"],
  ["St. Cloud", "MN", "St. Cloud, Minnesota"],
  ["Carthage", "MO", "Carthage, Missouri"],
  ["Excelsior Springs", "MO"],
  ["Joplin", "MO"],
  ["Liberty", "MO", "Liberty, Missouri"],
  ["Springfield", "MO", "Springfield, Missouri"],
  ["Ste. Genevieve", "MO"],
  ["Cleveland", "MS", "Cleveland, Mississippi"],
  ["Columbus", "MS", "Columbus, Mississippi"],
  ["Corinth", "MS"],
  ["Greenwood", "MS", "Greenwood, Mississippi"],
  ["Laurel", "MS", "Laurel, Mississippi"],
  ["Ridgeland", "MS"],
  ["Tupelo", "MS"],
  ["Billings", "MT"],
  ["Butte", "MT"],
  ["Helena", "MT", "Helena, Montana"],
  ["Livingston", "MT"],
  ["Missoula", "MT"],
  ["Red Lodge", "MT"],
  ["Boone", "NC", "Boone, North Carolina"],
  ["Brevard", "NC"],
  ["Burnsville", "NC", "Burnsville, North Carolina"],
  ["Edenton", "NC"],
  ["Franklin", "NC", "Franklin, North Carolina"],
  ["Kinston", "NC"],
  ["Tryon", "NC"],
  ["Fargo", "ND"],
  ["Nebraska City", "NE"],
  ["Cape May", "NJ"],
  ["Alamogordo", "NM"],
  ["Albuquerque", "NM"],
  ["Ruidoso", "NM"],
  ["Santa Fe", "NM"],
  ["Silver City", "NM", "Silver City, New Mexico"],
  ["Taos", "NM"],
  ["Carson City", "NV"],
  ["Henderson", "NV", "Henderson, Nevada"],
  ["Pahrump", "NV"],
  ["Jamestown", "NY", "Jamestown, New York"],
  ["Rochester", "NY", "Rochester, New York"],
  ["Athens", "OH", "Athens, Ohio"],
  ["Canton", "OH", "Canton, Ohio"],
  ["Bend", "OR", "Bend, Oregon"],
  ["Grants Pass", "OR"],
  ["Jacksonville", "OR"],
  ["Medford", "OR", "Medford, Oregon"],
  ["Tillamook", "OR", "Tillamook, Oregon"],
  ["Gettysburg", "PA"],
  ["York", "PA", "York, Pennsylvania"],
  ["Narragansett", "RI"],
  ["Aiken", "SC"],
  ["Beaufort", "SC", "Beaufort, South Carolina"],
  ["Folly Beach", "SC"],
  ["Watertown", "SD", "Watertown, South Dakota"],
  ["Bell Buckle", "TN"],
  ["Bristol", "TN", "Bristol, Tennessee"],
  ["Clarksville", "TN"],
  ["Collierville", "TN"],
  ["Lynchburg", "TN", "Lynchburg, Tennessee"],
  ["Alvin", "TX"],
  ["Amarillo", "TX"],
  ["Arlington", "TX", "Arlington, Texas"],
  ["Beaumont", "TX"],
  ["Boerne", "TX"],
  ["Brownsville", "TX"],
  ["Bryan", "TX", "Bryan, Texas"],
  ["Frisco", "TX"],
  ["Laredo", "TX"],
  ["Lufkin", "TX"],
  ["Marfa", "TX"],
  ["Midland", "TX", "Midland, Texas"],
  ["Odessa", "TX", "Odessa, Texas"],
  ["Pearland", "TX"],
  ["Plano", "TX"],
  ["Rockport", "TX", "Rockport, Texas"],
  ["Uvalde", "TX"],
  ["Wichita Falls", "TX"],
  ["St. George", "UT", "St. George, Utah"],
  ["Heber City", "UT"],
  ["Moab", "UT"],
  ["Abingdon", "VA"],
  ["Bedford", "VA", "Bedford, Virginia"],
  ["Big Stone Gap", "VA"],
  ["Chincoteague", "VA"],
  ["Culpeper", "VA"],
  ["Fredericksburg", "VA"],
  ["Harrisonburg", "VA"],
  ["La Conner", "WA"],
  ["Oak Harbor", "WA"],
  ["Renton", "WA"],
  ["Seattle", "WA"],
  ["Vancouver", "WA", "Vancouver, Washington"],
  ["Walla Walla", "WA"],
  ["Green Bay", "WI"],
  ["Kenosha", "WI"],
  ["Menomonie", "WI"],
  ["Sheboygan", "WI"],
  ["Stevens Point", "WI"],
  ["Superior", "WI", "Superior, Wisconsin"],
  ["Buckhannon", "WV"],
  ["Casper", "WY"],
  ["Cheyenne", "WY"],
  ["Cody", "WY", "Cody, Wyoming"],
  ["Fayetteville", "AR", "Fayetteville, Arkansas"],
  ["Monroe", "MI", "Monroe, Michigan"],
];

function norm(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function alreadyExists(placeName, stateSlug) {
  const n = norm(placeName);
  const aliases = new Set([n]);
  if (n.includes("st ")) aliases.add(n.replace(/\bst\b/g, "saint"));
  if (n === "st petersburg") aliases.add("st pete clearwater");
  if (n === "lake tahoe") aliases.add("north lake tahoe");
  if (n === "st george") aliases.add("greater zion");
  if (n === "cherokee") aliases.add("cherokee county");
  if (n === "york") aliases.add("york county");
  if (n === "tillamook") aliases.add("tillamook county");
  if (n === "fresno") aliases.add("fresno county");
  if (n === "uvalde") aliases.add("uvalde county");
  if (n === "shreveport") aliases.add("shreveport bossier");
  if (n === "bethany beach") aliases.add("bethany beach fenwick island");
  if (n === "rockport") aliases.add("rockport fulton");
  return existing.find((e) => {
    if (e.state !== stateSlug) return false;
    const en = norm(e.name);
    const es = norm(e.slug.replace(/^visit-/, "").replace(/-/g, " "));
    if (aliases.has(en) || aliases.has(es)) return true;
    // exact-ish containment only for longer names
    for (const a of aliases) {
      if (a.length < 5) continue;
      if (en === a || es === a) return true;
      if (en.startsWith(a + " ") || a.startsWith(en + " ")) return true;
    }
    return false;
  });
}

const create = [];
const skip = [];
for (const [placeName, abbr, wiki] of REQUESTED) {
  const [stateSlug, stateName] = STATE[abbr];
  const placeSlug = slugify(placeName === "St. George" ? "st-george" : placeName);
  const hit = alreadyExists(placeName, stateSlug);
  const row = {
    placeName: placeName === "St. George" ? "St. George" : placeName,
    placeSlug: placeName === "St. George" ? "st-george" : placeName === "Shreveport" ? "shreveport" : placeSlug,
    stateSlug,
    stateName,
    wikiTitle: wiki || `${placeName}, ${stateName}`,
    abbr,
  };
  if (hit) skip.push({ ...row, existing: hit });
  else create.push(row);
}

fs.writeFileSync(
  path.join(process.cwd(), ".tmp-major-destinations-plan.json"),
  JSON.stringify({ existingCount: existing.length, createCount: create.length, skipCount: skip.length, create, skip }, null, 2),
);
console.log("existing pages indexed", existing.length);
console.log("to create", create.length);
console.log("to skip", skip.length);
