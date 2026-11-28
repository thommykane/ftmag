import fs from "fs";
import path from "path";

const OUT = ".tmp-locations";
const inv = JSON.parse(fs.readFileSync(path.join(OUT, "inventory.json"), "utf8"));
fs.mkdirSync(path.join(OUT, "chunks"), { recursive: true });
fs.mkdirSync(path.join(OUT, "resolved"), { recursive: true });

const rows = inv.map((i) => {
  const imgs = i.images.filter((x) => !/full page ad|social media|videos/i.test(x.rel));
  return {
    id: i.id,
    issue: i.issue,
    folder: i.folder,
    docNames: i.docNames,
    docChars: i.docChars,
    urls: i.urls,
    nImages: i.nImages,
    imageSample: imgs.slice(0, 5).map((x) => x.rel),
    text: fs.existsSync(path.join(OUT, "text", i.id + ".txt"))
      ? fs.readFileSync(path.join(OUT, "text", i.id + ".txt"), "utf8").slice(0, 1600)
      : "",
  };
});

const N = 11;
const per = Math.ceil(rows.length / N);
for (let c = 0; c < N; c++) {
  const part = rows.slice(c * per, (c + 1) * per);
  fs.writeFileSync(path.join(OUT, "chunks", `chunk-${String(c + 1).padStart(2, "0")}.json`), JSON.stringify(part, null, 1));
  console.log(c + 1, part.length, part[0].id, part[part.length - 1].id, part[0].issue, "->", part[part.length - 1].issue);
}
