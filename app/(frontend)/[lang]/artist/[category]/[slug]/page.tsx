import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
import { artistProjectPath } from "@/lib/routes";
import { client } from "@/sanity/lib/client";
import { ARTIST_PROJECT_PATHS_QUERY } from "@/sanity/lib/queries";
import { artistCategoryByKey } from "@/lib/artist/categories";
import { ProjectPage } from "@/components/artist/project/ProjectPage";
import { loadCategory, loadProject } from "../../load";
import { artistProjectJsonLd, jsonLdHtml } from "@/lib/artist/jsonld";
import { artistMetadata, pick } from "../../meta";

type Props = { params: Promise<{ lang: string; category: string; slug: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  const rows = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(ARTIST_PROJECT_PATHS_QUERY)
    .catch(() => [] as { slug: string | null; cat: string | null }[]);
  return LOCALE_IDS.flatMap((lang) =>
    rows.flatMap((r) => {
      const c = artistCategoryByKey(r.cat ?? "");
      return c && r.slug ? [{ lang, category: c.slug, slug: r.slug }] : [];
    }),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category, slug } = await params;
  if (!isLocale(lang)) return {};
  const data = await loadProject(lang, category, slug);
  if (!data?.project) return {};
  const p = data.project;
  return artistMetadata(lang, (l) => artistProjectPath(l, category, slug), p.seo, {
    title: `${p.title}${p.subTitle ? ` — ${p.subTitle}` : ""} | Milo Weiler`,
    description: pick(p.description, lang)?.replace(/[*_#>]/g, "").slice(0, 160),
    image: p.mainImage?.image?.asset?.url,
  });
}

export default async function ArtistProjectPage({ params }: Props) {
  const { lang, category, slug } = await params;
  if (!isLocale(lang)) notFound();
  const data = await loadProject(lang, category, slug);
  if (!data?.project) notFound();
  const cat = await loadCategory(lang, category);
  const ld = artistProjectJsonLd(lang, category, pick(cat?.category?.name, lang) ?? category, slug, data.project);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <ProjectPage project={data.project} slug={slug} slugs={(data.slugs ?? []).filter(Boolean) as string[]} category={category} />
    </>
  );
}
