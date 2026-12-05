import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { ARTIST_SITEMAP_QUERY, CORPORATE_CASE_SLUGS_QUERY, SITEMAP_SERVICE_SLUGS_QUERY } from "@/sanity/lib/queries";
import { artistCategoryByKey } from "@/lib/artist/categories";
import { LOCALE_IDS } from "@/lib/i18n";
import { SITE_URL } from "@/lib/jsonld";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(SITEMAP_SERVICE_SLUGS_QUERY)
    .catch(() => [] as { slug: string | null }[]);
  const cases = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(CORPORATE_CASE_SLUGS_QUERY)
    .catch(() => [] as string[]);

  const artist = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(ARTIST_SITEMAP_QUERY)
    .catch(() => null);
  /* Artist chapter: start page, categories (not noIndex), projects with their photos (Google Images). */
  const artistPaths: { path: string; images?: string[]; lastModified?: string }[] = [
    { path: "/artist" },
    ...(artist?.categories ?? []).flatMap((c) => (c.slug && !c.noIndex ? [{ path: `/artist/${c.slug}`, lastModified: c._updatedAt }] : [])),
    ...(artist?.projects ?? []).flatMap((p) => {
      const cat = artistCategoryByKey(p.cat ?? "");
      if (!cat || !p.slug) return [];
      const images = (p.images ?? []).filter((u): u is string => !!u).map((u) => `${u}?w=1600` /* single param: Next does not escape & in image:loc */);
      return [{ path: `/artist/${cat.slug}/${p.slug}`, images, lastModified: p._updatedAt }];
    }),
  ];

  const paths = [
    "",
    "/prive",
    "/corporate",
    ...slugs.filter((s): s is { slug: string } => !!s.slug).map((s) => `/diensten/${s.slug}`),
    ...cases.map((slug) => `/corporate/work/${slug}`),
  ];

  /* Each path gets one entry (NL, the x-default) with the hreflang alternates. */
  const entry = (path: string) => ({
    url: `${SITE_URL}/${LOCALE_IDS[0]}${path}`,
    alternates: { languages: Object.fromEntries(LOCALE_IDS.map((lang) => [lang, `${SITE_URL}/${lang}${path}`])) },
  });
  const artistEntries: MetadataRoute.Sitemap = artistPaths.map(({ path, images, lastModified }) => ({
    ...entry(path),
    lastModified: lastModified ? new Date(lastModified) : new Date(),
    changeFrequency: "monthly",
    priority: path === "/artist" ? 1 : path.split("/").length <= 3 ? 0.8 : 0.6,
    ...(images?.length ? { images } : {}),
  }));
  return [...paths.map((path) => ({
    url: `${SITE_URL}/${LOCALE_IDS[0]}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: path.split("/").length <= 2 ? 1 : 0.8,
    alternates: {
      languages: Object.fromEntries(LOCALE_IDS.map((lang) => [lang, `${SITE_URL}/${lang}${path}`])),
    },
  }) satisfies MetadataRoute.Sitemap[number]), ...artistEntries];
}
