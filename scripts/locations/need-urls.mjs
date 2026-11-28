import fs from "fs";
const places = JSON.parse(fs.readFileSync(".tmp-locations/places.json", "utf8"));
const fill = {};
for (const f of fs.readdirSync(".tmp-locations").filter((x) => /^website-fill-\d+\.json$/.test(x))) Object.assign(fill, JSON.parse(fs.readFileSync(".tmp-locations/" + f, "utf8")));
const recovered = fs.existsSync(".tmp-locations/recovered-articles.json") ? JSON.parse(fs.readFileSync(".tmp-locations/recovered-articles.json", "utf8")) : {};
for (const [k, v] of Object.entries(recovered)) if (v.websiteUrl && !fill[k]) fill[k] = v.websiteUrl;
const need = places
  .filter((p) => !p.websiteUrl && !fill[p.key] && !(p.existing && p.existing.ctaUrl))
  .filter((p) => p.article || p.existing || true)
  .map((p) => ({ key: p.key, placeName: p.placeName, stateName: p.stateName, kind: p.kind, orgName: p.orgName, contributors: p.contributors.map((c) => c.folder).slice(0, 3) }));
fs.writeFileSync(".tmp-locations/need-urls.json", JSON.stringify(need, null, 1));
const N = 5;
const per = Math.ceil(need.length / N);
for (let i = 0; i < N; i++) fs.writeFileSync(`.tmp-locations/need-urls-${i + 1}.json`, JSON.stringify(need.slice(i * per, (i + 1) * per), null, 1));
console.log("need urls", need.length, "per", per);
