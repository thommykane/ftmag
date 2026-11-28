import fs from "fs";
const places = JSON.parse(fs.readFileSync(".tmp-locations/places.json", "utf8"));
const rows = places.map((p) => [
  p.key, p.kind, p.existing ? "EX:" + p.existing.kind + ":" + p.existing.slug : "NEW",
  p.article ? "art:" + p.article.issue.replace(/Food (&|and) Travel /, "").replace("Magazine ", "") : "NOART",
  "imgs:" + p.imageSources.map((s) => s.n).join("/"), p.websiteUrl ? "url" : "NOURL", "x" + p.contributors.length,
].join(" | "));
fs.writeFileSync(".tmp-locations/summary.txt", rows.join("\n"));
console.log(rows.length);
const filt = process.argv[2];
if (filt) console.log(rows.filter((r) => new RegExp(filt, "i").test(r)).join("\n"));
