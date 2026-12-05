import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
import { artistCategoryPath } from "@/lib/routes";
import { ARTIST_CATEGORIES } from "@/lib/artist/categories";
import { CategoryPage } from "@/components/artist/CategoryPage";
import { loadCategory } from "../load";
import { artistCollectionJsonLd, jsonLdHtml } from "@/lib/artist/jsonld";
import { artistMetadata, pick } from "../meta";

type Props = { params: Promise<{ lang: string; category: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALE_IDS.flatMap((lang) => ARTIST_CATEGORIES.map((c) => ({ lang, category: c.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category } = await params;
  if (!isLocale(lang)) return {};
  const data = await loadCategory(lang, category);
  if (!data) return {};
  const name = pick(data.category?.name, lang) ?? category;
  return artistMetadata(lang, (l) => artistCategoryPath(l, category), data.category?.seo, {
    title: `${name} | Milo Weiler`,
    description: pick(data.category?.description, lang),
    image: data.projects?.[0]?.mainImage?.image?.asset?.url,
  });
}

export default async function ArtistCategoryPage({ params }: Props) {
  const { lang, category } = await params;
  if (!isLocale(lang)) notFound();
  const data = await loadCategory(lang, category);
  if (!data) notFound();
  const projects = data.projects ?? [];
  const ld = artistCollectionJsonLd(lang, category, pick(data.category?.seo?.title, lang) || pick(data.category?.name, lang) || category, pick(data.category?.seo?.description, lang) || pick(data.category?.description, lang), projects);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <CategoryPage category={category} projects={projects} />
    </>
  );
}
