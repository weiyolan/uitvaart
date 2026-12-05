/* A case as its own URL: the corporate site with that case open (shareable,
   indexable). Opening a case on the site pushes this URL; closing returns. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { CORPORATE_CASE_SEO_QUERY, CORPORATE_CASE_SLUGS_QUERY } from "@/sanity/lib/queries";
import { sanityFetch } from "@/sanity/lib/live";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
import { corporateCasePath } from "@/lib/routes";
import { SITE_URL } from "@/lib/jsonld";
import { CorporateSite } from "@/components/corporate/CorporateSite";
import { JsonLd } from "@/components/shared/JsonLd";
import type { ImageGallery } from "schema-dts";
import { loadCorporate } from "../../load";

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export async function generateStaticParams() {
  const slugs = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(CORPORATE_CASE_SLUGS_QUERY)
    .catch(() => [] as string[]);
  return LOCALE_IDS.flatMap((lang) => slugs.map((slug) => ({ lang, slug })));
}

async function caseOf(lang: string, slug: string) {
  if (!isLocale(lang)) return null;
  const loaded = await loadCorporate(lang);
  const c = loaded.content.cases.find((x) => x.slug === slug);
  return c ? { ...loaded, c } : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const r = await caseOf(lang, slug);
  if (!r) return {};
  const { c, content } = r;
  const { data: seo } = await sanityFetch({ query: CORPORATE_CASE_SEO_QUERY, params: { slug, lang }, stega: false });
  const cover = content.images[c.cover || c.imgs[0]];
  const ogUrl = seo?.image || cover?.url;
  const title = seo?.title?.trim() || `${c.client} · ${c.title}${c.city ? `, ${c.city}` : ""} | Milo Weiler`;
  return {
    title,
    description: seo?.description?.trim() || c.desc || `${c.disc} photography for ${c.client}${c.city ? ` in ${c.city}` : ""} by Milo Weiler.`,
    robots: seo?.noIndex ? { index: false, follow: true } : undefined,
    alternates: {
      canonical: corporateCasePath(lang as (typeof LOCALE_IDS)[number], slug),
      languages: Object.fromEntries(LOCALE_IDS.map((l) => [l, corporateCasePath(l, slug)])),
    },
    openGraph: ogUrl ? { images: [{ url: `${ogUrl}?w=1200&h=630&fit=crop`, width: 1200, height: 630 }] } : undefined,
    other: { "theme-color": "#FCF9EE" },
  };
}

export default async function CorporateCasePage({ params }: PageProps) {
  const { lang, slug } = await params;
  const r = await caseOf(lang, slug);
  if (!r) notFound();
  const { c, content, key } = r;
  const url = `${SITE_URL}${corporateCasePath(content.lang, slug)}`;
  return (
    <>
      <JsonLd<ImageGallery>
        data={{
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          "@id": url,
          url,
          name: `${c.client} · ${c.title}`,
          description: c.desc || undefined,
          creator: { "@id": `${SITE_URL}/#corporate` },
          locationCreated: c.city ? { "@type": "Place", name: c.city } : undefined,
          dateCreated: c.year || undefined,
          image: c.imgs.slice(0, 12).flatMap((id) => (content.images[id]?.url ? [content.images[id].url] : [])),
        }}
      />
      <CorporateSite key={key} content={content} initialCase={slug} />
    </>
  );
}
