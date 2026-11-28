export const STATES = {
  AL: ["alabama", "Alabama"], AK: ["alaska", "Alaska"], AZ: ["arizona", "Arizona"], AR: ["arkansas", "Arkansas"],
  CA: ["california", "California"], CO: ["colorado", "Colorado"], CT: ["connecticut", "Connecticut"],
  DE: ["delaware", "Delaware"], FL: ["florida", "Florida"], GA: ["georgia", "Georgia"], HI: ["hawaii", "Hawaii"],
  ID: ["idaho", "Idaho"], IL: ["illinois", "Illinois"], IN: ["indiana", "Indiana"], IA: ["iowa", "Iowa"],
  KS: ["kansas", "Kansas"], KY: ["kentucky", "Kentucky"], LA: ["louisiana", "Louisiana"], ME: ["maine", "Maine"],
  MD: ["maryland", "Maryland"], MA: ["massachusetts", "Massachusetts"], MI: ["michigan", "Michigan"],
  MN: ["minnesota", "Minnesota"], MS: ["mississippi", "Mississippi"], MO: ["missouri", "Missouri"],
  MT: ["montana", "Montana"], NE: ["nebraska", "Nebraska"], NV: ["nevada", "Nevada"],
  NH: ["new-hampshire", "New Hampshire"], NJ: ["new-jersey", "New Jersey"], NM: ["new-mexico", "New Mexico"],
  NY: ["new-york", "New York"], NC: ["north-carolina", "North Carolina"], ND: ["north-dakota", "North Dakota"],
  OH: ["ohio", "Ohio"], OK: ["oklahoma", "Oklahoma"], OR: ["oregon", "Oregon"], PA: ["pennsylvania", "Pennsylvania"],
  RI: ["rhode-island", "Rhode Island"], SC: ["south-carolina", "South Carolina"], SD: ["south-dakota", "South Dakota"],
  TN: ["tennessee", "Tennessee"], TX: ["texas", "Texas"], UT: ["utah", "Utah"], VT: ["vermont", "Vermont"],
  VA: ["virginia", "Virginia"], WA: ["washington", "Washington"], WV: ["west-virginia", "West Virginia"],
  WI: ["wisconsin", "Wisconsin"], WY: ["wyoming", "Wyoming"],
};
export const slugify = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const STOP = new Set(["county", "parish", "of", "the", "visit", "explore", "greater", "country", "resort", "casino", "and", "area", "convention", "visitors", "bureau", "cvb", "tourism", "village", "borough", "discover", "experience", "in", "at"]);
export function normTokens(name) {
  return slugify(name.replace(/^\s*(city|town|village)\s+of\s+/i, "").replace(/['\u2019]s\b/g, "s"))
    .split("-")
    .filter((t) => t && !STOP.has(t));
}
export const normKey = (name) => normTokens(name).join(" ");
