import fs from "fs";
const t = fs.readFileSync("src/data/destinations/locationsData.ts", "utf8");
const paths = [...t.matchAll(/"(\/destinations\/[^"]+)"/g)].map((m) => m[1]);
const missing = [...new Set(paths)].filter((p) => !fs.existsSync("public" + p));
console.log("refs", paths.length, "missing", missing.length, missing.slice(0, 5));
// all existing-page images referenced still on disk
for (const f of fs.readdirSync("src/data/destinations").filter((x) => x.endsWith(".ts"))) {
  const s = fs.readFileSync("src/data/destinations/" + f, "utf8");
  const ps = [...new Set([...s.matchAll(/"(\/destinations\/[^"]+\.(?:jpe?g|png))"/g)].map((m) => m[1]))];
  const miss = ps.filter((p) => !fs.existsSync("public" + p));
  if (miss.length) console.log(f, "missing", miss.length, miss.slice(0, 3));
}
