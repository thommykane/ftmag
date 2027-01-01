/**
 * CMS media is served from cms.foodandtravelmagazine.com.
 * Normalize those URLs to HTTPS so browsers can load images on the marketing site.
 */
const CMS_HOST_RE = /^https?:\/\/(?:www\.)?cms\.foodandtravelmagazine\.com/i;
const CMS_HTTPS_ORIGIN = "https://cms.foodandtravelmagazine.com";

export function rewriteCmsMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (!CMS_HOST_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return `${CMS_HTTPS_ORIGIN}${parsed.pathname}${parsed.search}`;
  } catch {
    return trimmed;
  }
}

/** Rewrite cms host URLs inside HTML attributes (src, srcset, href). */
export function rewriteCmsMediaUrlsInHtml(html: string): string {
  if (!html || !/cms\.foodandtravelmagazine\.com/i.test(html)) return html;
  return html.replace(
    /https?:\/\/(?:www\.)?cms\.foodandtravelmagazine\.com/gi,
    CMS_HTTPS_ORIGIN,
  );
}
