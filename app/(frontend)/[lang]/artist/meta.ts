import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/routes";

type Seo = { title?: string | null; description?: string | null; image?: string | null; noIndex?: boolean | null } | null | undefined;
type L = { en?: string | null; fr?: string | null; nl?: string | null } | null | undefined;
export const pick = (o: L, lang: Locale) => o?.[lang] ?? o?.en ?? o?.nl ?? undefined;

/** Shared metadata of the artist pages: canonical + hreflang, OG 1200×630, robots. */
export function artistMetadata(
  lang: Locale,
  path: (l: Locale) => string,
  seo: { title?: L; description?: L; image?: string | null; noIndex?: boolean | null } | Seo,
  fallback: { title: string; description?: string; image?: string | null },
): Metadata {
  const s = (seo ?? {}) as { title?: L; description?: L; image?: string | null; noIndex?: boolean | null };
  const title = pick(s.title, lang) || fallback.title;
  const description = pick(s.description, lang) || fallback.description;
  const image = s.image || fallback.image;
  const og = image ? `${image}?w=1200&h=630&fit=crop&auto=format` : undefined;
  return {
    title,
    description,
    alternates: { canonical: path(lang), languages: languageAlternates(path) },
    openGraph: { title, description, url: path(lang), type: "website", images: og ? [{ url: og, width: 1200, height: 630 }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: og ? [og] : undefined },
    robots: s.noIndex ? { index: false, follow: true } : undefined,
  };
}
