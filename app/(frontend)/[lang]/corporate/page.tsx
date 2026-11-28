import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/live";
import { CORPORATE_QUERY } from "@/sanity/lib/queries";
import { isLocale } from "@/lib/i18n";
import { corporatePath, entryPath, homePath, languageAlternates } from "@/lib/routes";
import { corporateJsonLd } from "@/lib/jsonld";
import { CorporateApp } from "@/components/corporate/CorporateApp";
import { CorporateMarkup } from "@/components/corporate/markup";
import { buildCorporate } from "@/components/corporate/content";
import { JsonLd } from "@/components/shared/JsonLd";

type PageProps = { params: Promise<{ lang: string }> };

const TITLE = "Corporate & Event Photographer in Brussels | Milo Weiler";
const DESCRIPTION =
  "Corporate and event photographer in Brussels and Antwerp. Conferences, summits and brand events across Belgium and Europe, with same-evening highlights and next-day galleries.";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { data } = await sanityFetch({ query: CORPORATE_QUERY, params: { lang }, stega: false });
  const seo = data?.page?.seo;
  return {
    title: seo?.title || TITLE,
    description: seo?.description || DESCRIPTION,
    alternates: { canonical: corporatePath(lang), languages: languageAlternates(corporatePath) },
    openGraph: seo?.ogImage ? { images: [{ url: `${seo.ogImage}?w=1200&h=630&fit=crop`, width: 1200, height: 630 }] } : undefined,
    robots: seo?.noIndex ? "noindex" : undefined,
    other: { "theme-color": "#FCF9EE" },
  };
}

export default async function CorporatePage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  // stega off: the engine compares and splits these strings; invisible markers would break it.
  const { data } = await sanityFetch({ query: CORPORATE_QUERY, params: { lang }, stega: false });
  const { props, overrides } = buildCorporate(data, {
    privateHref: homePath(lang),
    entryHref: entryPath(lang),
    langEnHref: corporatePath("en"),
    langNlHref: corporatePath("nl"),
    langFrHref: corporatePath("fr"),
    langEnCls: lang === "en" ? "on" : "",
    langNlCls: lang === "nl" ? "on" : "",
    langFrCls: lang === "fr" ? "on" : "",
  });
  return (
    <>
      <JsonLd data={corporateJsonLd(data?.business, lang)} />
      <CorporateApp overrides={overrides}>
        <CorporateMarkup p={props} />
      </CorporateApp>
    </>
  );
}
