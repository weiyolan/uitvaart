import type { Metadata } from "next";
import { withSiteLabels } from "@/lib/ui-strings/site";
import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { sanityFetch } from "@/sanity/lib/live";
import { OG_FALLBACK_QUERY, SERVICE_QUERY, SERVICE_SEO_QUERY, SERVICE_SLUGS_QUERY } from "@/sanity/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { ServicePageApp } from "@/components/service/ServicePageApp";
import { JsonLd } from "@/components/shared/JsonLd";
import { isLocale } from "@/lib/i18n";
import { servicePath, homePath } from "@/lib/routes";
import { professionalService, serviceJsonLd, faqPage, breadcrumbs, SITE_URL } from "@/lib/jsonld";

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export async function generateStaticParams() {
  const slugs = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(SERVICE_SLUGS_QUERY);
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const [{ data }, { data: og }] = await Promise.all([
    sanityFetch({ query: SERVICE_SEO_QUERY, params: { lang, slug }, stega: false }),
    sanityFetch({ query: OG_FALLBACK_QUERY, params: { lang }, stega: false }),
  ]);
  if (!data) return {};
  const img = data.ogImage?.url ? data.ogImage : og?.private;
  return pageMetadata({
    lang,
    path: (l) => servicePath(l, slug),
    title: data.title,
    description: data.description,
    image: img?.url,
    imageAlt: img?.alt,
    noIndex: data.noIndex,
  });
}

export default async function DienstPage({ params }: PageProps) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const { data } = await sanityFetch({ query: SERVICE_QUERY, params: { lang, slug } });
  if (!data?.page || !data?.settings) notFound();

  const b = data.settings.business;
  const pageUrl = `${SITE_URL}${servicePath(lang, slug)}`;
  const serviceName = data.page.name || data.page.head.title.join(" ");
  const faqItems = data.page.faq.items.filter((it) => it.q && it.a);

  return (
    <>
      <JsonLd data={professionalService(b, b.jobTitle)} />
      <JsonLd
        data={serviceJsonLd({
          name: serviceName,
          description: data.page.head.sub,
          url: pageUrl,
          businessName: b.siteName,
        })}
      />
      {faqItems.length > 0 && <JsonLd data={faqPage(faqItems)} />}
      <JsonLd
        data={breadcrumbs([
          { name: b.siteName, url: `${SITE_URL}${homePath(lang)}` },
          { name: serviceName, url: pageUrl },
        ])}
      />
      <ServicePageApp lang={lang} settings={withSiteLabels(data.settings, lang)} page={data.page} others={data.others} />
    </>
  );
}
