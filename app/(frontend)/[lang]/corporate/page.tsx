import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { corporatePath, languageAlternates } from "@/lib/routes";
import { CorporateApp } from "@/components/corporate/CorporateApp";
import { CorporateMarkup } from "@/components/corporate/markup";
import { JsonLd } from "@/components/shared/JsonLd";
import { corporateJsonLd } from "@/lib/jsonld";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    title: "Corporate & Event Photographer in Brussels | Milo Weiler",
    description:
      "Corporate and event photographer in Brussels and Antwerp. Conferences, summits and brand events across Belgium and Europe, with same-evening highlights and next-day galleries.",
    alternates: { canonical: corporatePath(lang), languages: languageAlternates(corporatePath) },
    other: { "theme-color": "#FCF9EE" },
  };
}


export default async function CorporatePage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <>
      <JsonLd data={corporateJsonLd(null, lang)} />
      <CorporateApp>
        <CorporateMarkup />
      </CorporateApp>
    </>
  );
}
