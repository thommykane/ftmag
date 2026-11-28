/**
 * Live WordPress CMS (SiteGround).
 * Prefer HTTP until the new SSL cert is installed/propagated on cms.foodandtravelmagazine.com
 * (as of now the host still presents a cert that expired Nov 5, 2026).
 */
const CMS_ORIGIN = "http://cms.foodandtravelmagazine.com";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

/** True when env mistakenly points at the Next.js marketing site (no WP REST there). */
function isMarketingSite(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
    return host === "foodandtravelmagazine.com";
  } catch {
    return false;
  }
}

/** Prefer HTTP for cms.* while the SSL certificate is expired. */
function normalizeCmsOrigin(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.replace(/^www\./i, "").toLowerCase() === "cms.foodandtravelmagazine.com") {
      return CMS_ORIGIN;
    }
  } catch {
    /* keep as-is */
  }
  return stripTrailingSlash(url);
}

/**
 * Base URL for WP REST API, e.g. http://cms.foodandtravelmagazine.com/wp-json
 * Falls back to the CMS when WORDPRESS_URL is unset or pointed at the marketing site.
 */
export function getWordPressApiBase(): string | null {
  const explicit = process.env.WORDPRESS_API_URL?.trim();
  if (explicit) {
    const base = normalizeCmsOrigin(explicit);
    return /\/wp-json$/i.test(base) ? base : `${base}/wp-json`;
  }

  const configured = process.env.WORDPRESS_URL?.trim();
  if (configured) {
    if (isMarketingSite(configured)) return `${CMS_ORIGIN}/wp-json`;
    return `${normalizeCmsOrigin(configured)}/wp-json`;
  }

  return `${CMS_ORIGIN}/wp-json`;
}

export function isWordPressConfigured(): boolean {
  return !!getWordPressApiBase();
}
