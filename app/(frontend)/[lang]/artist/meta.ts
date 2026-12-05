import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

type Seo = { title?: string | null; description?: string | null; image?: string | null; noIndex?: boolean | null } | null | undefined;
type L = { en?: string | null; fr?: string | null; nl?: string | null } | null | undefined;
export const pick = (o: L, lang: Locale) => o?.[lang] ?? o?.en ?? o?.nl ?? undefined;

/** Shared metadata of the artist pages (canonical + hreflang, OG/Twitter 1200×630, robots). */
export function artistMetadata(
  lang: Locale,
  path: (l: Locale) => string,
  seo: { title?: L; description?: L; image?: string | null; noIndex?: boolean | null } | Seo,
  fallback: { title: string; description?: string; image?: string | null },
): Metadata {
  const s = (seo ?? {}) as { title?: L; description?: L; image?: string | null; noIndex?: boolean | null };
  return pageMetadata({
    lang,
    path,
    title: pick(s.title, lang) || fallback.title,
    description: pick(s.description, lang) || fallback.description,
    image: s.image || fallback.image,
    noIndex: s.noIndex,
  });
}
