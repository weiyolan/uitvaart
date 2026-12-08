import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { artistPath } from "@/lib/routes";
import { ArtistHome } from "@/components/artist/carousel/ArtistHome";
import { loadHome } from "./load";
import { artistHomeJsonLd, jsonLdHtml } from "@/lib/artist/jsonld";
import { artistMetadata, pick } from "./meta";
import { plainExcerpt } from "@/lib/artist/excerpt";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const data = await loadHome(lang);
  const first = data?.projects?.[0];
  return artistMetadata(lang, artistPath, data?.seo, {
    title: "Milo Weiler — Photographer",
    description: plainExcerpt(pick(first?.description, lang), 160) || undefined,
    image: first?.cover?.image?.asset?.url,
  });
}

export default async function ArtistHomePage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const data = await loadHome(lang);
  const projects = data?.projects ?? [];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(artistHomeJsonLd(lang, projects)) }} />
      <ArtistHome projects={projects} portrait={data?.portrait ?? null} />
    </>
  );
}
