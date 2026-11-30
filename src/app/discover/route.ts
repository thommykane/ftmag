import { NextResponse } from "next/server";
import { getAllPlacePages } from "@/data/destinations/fall2026Places";
import { VISIT_GUIDES } from "@/data/destinations/visitGuides";

export const dynamic = "force-dynamic";

/** Redirects to a random top-destination page (cities and counties only, never states). */
export function GET(request: Request) {
  const paths = new Set<string>();

  for (const p of getAllPlacePages()) {
    paths.add(
      p.kind === "county"
        ? `/visit/${p.stateSlug}/counties/${p.placeSlug}`
        : `/visit/${p.stateSlug}/cities/${p.placeSlug}`,
    );
  }
  for (const g of VISIT_GUIDES) {
    paths.add(`/visit/${g.stateSlug}/${g.visitSlug}`);
  }

  const list = Array.from(paths);
  const pick = list.length ? list[Math.floor(Math.random() * list.length)] : "/top-destinations";

  const res = NextResponse.redirect(new URL(pick, request.url), 307);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}
