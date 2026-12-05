import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { corporatePath } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/lib/live";
import { OG_FALLBACK_QUERY } from "@/sanity/lib/queries";
import { corporateJsonLd } from "@/lib/jsonld";
import { CorporateSite } from "@/components/corporate/CorporateSite";
import { JsonLd } from "@/components/shared/JsonLd";
import { CORPORATE_DESCRIPTION, CORPORATE_TITLE, loadCorporate } from "./load";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const [{ data }, { data: og }] = await Promise.all([
    loadCorporate(lang),
    sanityFetch({ query: OG_FALLBACK_QUERY, params: { lang }, stega: false }),
  ]);
  const seo = data?.page?.seo;
  const fb = og?.corporate;
  return {
    ...pageMetadata({
      lang,
      path: corporatePath,
      title: seo?.title || CORPORATE_TITLE,
      description: seo?.description || CORPORATE_DESCRIPTION,
      image: seo?.ogImage || fb?.url,
      imageAlt: seo?.ogImage ? undefined : fb?.alt,
      noIndex: seo?.noIndex,
    }),
    other: { "theme-color": "#FCF9EE" },
  };
}

export default async function CorporatePage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { data, content, key } = await loadCorporate(lang);
  return (
    <>
      <JsonLd data={corporateJsonLd(data?.business, lang)} />
      <CorporateSite key={key} content={content} />
    </>
  );
}
