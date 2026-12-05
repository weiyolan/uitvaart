import type { MetadataRoute } from "next";
import { LOCALE_IDS, type Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/jsonld";
import { langPrefix, languageAlternates } from "@/lib/routes";
import { latest, loadSiteIndex } from "@/lib/site-index";

type Page = { path: string; lastModified?: Date; priority: number; images?: string[] };

/* Every indexable page in every language: one <url> per locale, each listing
   all language versions + x-default (what Google asks for hreflang in
   sitemaps), lastmod from Sanity (Bing relies on it) and photos for Google
   Images. Non-indexed documents (seo.noIndex) are left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const d = await loadSiteIndex();
  const site = d?.settings?._updatedAt;
  /* Single query param: Next does not escape & inside <image:loc>. */
  const imgs = (urls: (string | null)[] | null | undefined) => (urls ?? []).filter((u): u is string => !!u).map((u) => `${u}?w=1600`);

  const pages: Page[] = [];
  if (!d?.entry?.noIndex) pages.push({ path: "", lastModified: latest(d?.entry?._updatedAt, site), priority: 1 });
  if (!d?.home?.noIndex) pages.push({ path: "/prive", lastModified: latest(d?.home?._updatedAt, site), priority: 1 });
  for (const s of d?.services ?? []) {
    if (s.slug) pages.push({ path: `/diensten/${s.slug}`, lastModified: latest(s._updatedAt, site), priority: 0.8 });
  }
  if (!d?.corporate?.noIndex) {
    pages.push({ path: "/corporate", lastModified: latest(d?.corporate?._updatedAt, ...(d?.cases ?? []).map((c) => c._updatedAt)), priority: 1 });
  }
  for (const c of d?.cases ?? []) {
    if (c.slug) pages.push({ path: `/corporate/work/${c.slug}`, lastModified: latest(c._updatedAt), priority: 0.7, images: imgs(c.images) });
  }
  if (!d?.artist?.noIndex) {
    pages.push({ path: "/artist", lastModified: latest(d?.artist?._updatedAt, ...(d?.projects ?? []).map((p) => p._updatedAt)), priority: 1 });
  }
  for (const p of d?.projects ?? []) {
    if (p.slug) pages.push({ path: `/artist/${p.slug}`, lastModified: latest(p._updatedAt), priority: 0.7, images: imgs(p.images) });
  }

  return pages.flatMap(({ path, lastModified, priority, images }) => {
    // Dutch without prefix (lib/routes.ts): https://…/prive, https://…/en/prive
    const at = (l: Locale) => `${SITE_URL}${langPrefix(l) + path || "/"}`;
    return LOCALE_IDS.map((lang) => ({
      url: at(lang),
      lastModified,
      changeFrequency: "monthly" as const,
      priority,
      alternates: { languages: languageAlternates(at) },
      ...(images?.length ? { images } : {}),
    }));
  });
}
