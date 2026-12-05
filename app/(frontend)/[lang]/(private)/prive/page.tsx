import type { Metadata } from "next";
import { withSiteLabels } from "@/lib/ui-strings/site";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/live";
import { HOME_QUERY, HOME_SEO_QUERY, OG_FALLBACK_QUERY } from "@/sanity/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { LandingApp } from "@/components/landing/LandingApp";
import { JsonLd } from "@/components/shared/JsonLd";
import { isLocale } from "@/lib/i18n";
import { homePath } from "@/lib/routes";
import { professionalService } from "@/lib/jsonld";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const [{ data }, { data: og }] = await Promise.all([
    sanityFetch({ query: HOME_SEO_QUERY, params: { lang }, stega: false }),
    sanityFetch({ query: OG_FALLBACK_QUERY, params: { lang }, stega: false }),
  ]);
  if (!data) return {};
  const img = data.ogImage?.url ? data.ogImage : og?.private;
  return pageMetadata({ lang, path: homePath, title: data.title, description: data.description, image: img?.url, imageAlt: img?.alt, noIndex: data.noIndex });
}

export default async function Home({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { data } = await sanityFetch({ query: HOME_QUERY, params: { lang } });
  if (!data?.settings || !data?.home || data.services.length < 3) notFound();
  const b = data.settings.business;
  return (
    <>
      <JsonLd data={professionalService(b, b.jobTitle)} />
      <LandingApp lang={lang} settings={withSiteLabels(data.settings, lang)} home={data.home} services={data.services} />
    </>
  );
}
