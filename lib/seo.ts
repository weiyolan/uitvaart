import type { Metadata } from "next";
import type { Locale } from "./i18n";
import { languageAlternates } from "./routes";
import { plainExcerpt } from "./artist/excerpt";

export const SITE_NAME = "Milo Weiler";

/* og:locale per site language (Belgian Dutch/French, international English). */
export const OG_LOCALE: Record<Locale, string> = { nl: "nl_BE", en: "en_GB", fr: "fr_BE" };

/* Share image from a Sanity CDN URL: 1200×630 crop as JPEG (the assets are
   WebP, which not every social crawler renders). */
export function ogImageUrl(url: string): string {
  return `${url.split("?")[0]}?w=1200&h=630&fit=crop&fm=jpg&q=80`;
}

/**
 * The complete per-page SEO metadata: canonical + hreflang, Open Graph
 * (title, description, url, locale, site name, image) and the Twitter/X card.
 * Pages must pass everything here: Next merges metadata shallowly, so a page's
 * `openGraph` replaces the layout's entirely.
 */
export function pageMetadata(opts: {
  lang: Locale;
  path: (l: Locale) => string;
  title: string;
  description?: string | null;
  image?: string | null;
  imageAlt?: string | null;
  noIndex?: boolean | null;
  type?: "website" | "article" | "profile";
}): Metadata {
  const { lang, path } = opts;
  /* One clean snippet: first paragraph only (service intros carry a second
     "call me" block), no markdown, ≤ 160 chars (what Google/Bing show). */
  const description = plainExcerpt(opts.description?.trim().split(/\n\s*\n/)[0], 160) || undefined;
  const title = opts.title.replace(/\s+/g, " ").trim();
  const image = opts.image ? ogImageUrl(opts.image) : undefined;
  const alt = opts.imageAlt?.trim() || title;
  return {
    title,
    description,
    alternates: { canonical: path(lang), languages: languageAlternates(path) },
    openGraph: {
      title,
      description,
      url: path(lang),
      siteName: SITE_NAME,
      locale: OG_LOCALE[lang],
      alternateLocale: (Object.keys(OG_LOCALE) as Locale[]).filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      type: opts.type ?? "website",
      images: image ? [{ url: image, width: 1200, height: 630, alt }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [{ url: image, alt }] : undefined,
    },
    /* Only when set: an explicit `robots: undefined` would wipe the layout's googleBot directives. */
    ...(opts.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
