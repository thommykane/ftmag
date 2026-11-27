/**
 * Upsert Holiday 2026 magazine into the DB.
 * Run: node scripts/add-holiday-2026-magazine.mjs
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const COVER = "/magazines/cover-thumbnails/foodandtravel-holiday-2026.jpg";
const FLIP = "https://magazines.foodandtravelmagazine.com/books/ubfj/";
const BLURB =
  "The Holiday 2026 Special Issue of Food & Travel Magazine opens with an exclusive cover interview with Chef Guy Fieri—restaurateur, Emmy Award-winning host, and the Mayor of Flavortown—on the road from Diners, Drive-Ins and Dives to a Hollywood Walk of Fame star. Holiday spirit meets destination travel inside: Christmas in Canton, Illinois; a pour-with-a-view trip through Missouri Wine Country; and stops from Ann Arbor and Athens to Crawford County, York County, Kennebunkport, Folly Beach, Alpharetta, Columbus, Rutherford County, Little Rock, Louisiana’s River Parishes, Santa Fe, Greater Zion, Lodi, and Walla Walla. Also featured: an exclusive conversation with Chef Daniel Boulud on French technique and America’s culinary scene. This edition is built for the table and the trip—where to go, what to taste, and why it matters this season.";

async function main() {
  // Fall 2026 was entered with year 2027; correct so Holiday sorts as latest.
  const fall = await prisma.magazine.findFirst({
    where: {
      OR: [{ slug: "fall-2026" }, { slug: "food-travel-magazine-fall-2026" }, { displayTitle: { contains: "Fall 2026" } }],
    },
  });
  if (fall && fall.releaseDate.getUTCFullYear() >= 2027) {
    await prisma.magazine.update({
      where: { id: fall.id },
      data: {
        releaseDate: new Date("2026-10-24"),
        releaseLabel: "October 24, 2026",
      },
    });
    console.log("Fixed", fall.slug, "release date to 2026-10-24");
  }

  const data = {
    displayTitle: "Holiday 2026",
    releaseDate: new Date("2026-11-09"),
    releaseLabel: "November 9, 2026",
    blurb: BLURB,
    coverSrc: COVER,
    pdfSrc: "",
    flipbookUrl: FLIP,
    purchaseUrl: null,
  };

  const existing = await prisma.magazine.findUnique({ where: { slug: "holiday-2026" } });
  if (existing) {
    const updated = await prisma.magazine.update({
      where: { slug: "holiday-2026" },
      data,
    });
    console.log("Updated", updated.slug, updated.releaseLabel);
  } else {
    const created = await prisma.magazine.create({
      data: { slug: "holiday-2026", ...data },
    });
    console.log("Created", created.slug, created.releaseLabel);
  }

  const top = await prisma.magazine.findMany({
    orderBy: { releaseDate: "desc" },
    take: 5,
    select: { slug: true, displayTitle: true, releaseLabel: true, blurb: true, flipbookUrl: true },
  });
  for (const r of top) {
    console.log("-", r.displayTitle, "|", r.releaseLabel);
    console.log(" ", (r.blurb || "").slice(0, 120) + "…");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
