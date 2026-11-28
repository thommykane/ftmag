/**
 * CMS media is served from cms.foodandtravelmagazine.com, whose HTTPS cert is expired.
 * Rewrite those URLs to a same-origin proxy path so browsers can load images on the HTTPS site.
 */
const CMS_HOST_RE = /^https?:\/\/(?:www\.)?cms\.foodandtravelmagazine\.com/i;

export function rewriteCmsMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (!CMS_HOST_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return `/cms-media${parsed.pathname}${parsed.search}`;
  } catch {
    return trimmed;
  }
}

/** Rewrite cms host URLs inside HTML attributes (src, srcset, href). */
export function rewriteCmsMediaUrlsInHtml(html: string): string {
  if (!html || !/cms\.foodandtravelmagazine\.com/i.test(html)) return html;
  return html.replace(
    /https?:\/\/(?:www\.)?cms\.foodandtravelmagazine\.com(\/[^"'\\\s>]*)/gi,
    (_match, path: string) => `/cms-media${path}`,
  );
}
