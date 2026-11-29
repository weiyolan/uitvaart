import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { corporatePath, languageAlternates } from "@/lib/routes";
import { corporateJsonLd } from "@/lib/jsonld";
import { CorporateSite } from "@/components/corporate/CorporateSite";
import { JsonLd } from "@/components/shared/JsonLd";
import { CORPORATE_DESCRIPTION, CORPORATE_TITLE, loadCorporate } from "./load";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { data } = await loadCorporate(lang);
  const seo = data?.page?.seo;
  return {
    title: seo?.title || CORPORATE_TITLE,
    description: seo?.description || CORPORATE_DESCRIPTION,
    alternates: { canonical: corporatePath(lang), languages: languageAlternates(corporatePath) },
    openGraph: seo?.ogImage ? { images: [{ url: `${seo.ogImage}?w=1200&h=630&fit=crop`, width: 1200, height: 630 }] } : undefined,
    robots: seo?.noIndex ? "noindex" : undefined,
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
