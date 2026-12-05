import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
import { artistProjectPath } from "@/lib/routes";
import { client } from "@/sanity/lib/client";
import { ARTIST_PROJECT_PATHS_QUERY } from "@/sanity/lib/queries";
import { ProjectPage } from "@/components/artist/project/ProjectPage";
import type { ArtistImage } from "@/components/artist/SanityImage";
import { loadProject } from "../load";
import { artistProjectJsonLd, jsonLdHtml } from "@/lib/artist/jsonld";
import { artistMetadata, pick } from "../meta";
import { plainExcerpt } from "@/lib/artist/excerpt";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  const rows = await client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(ARTIST_PROJECT_PATHS_QUERY)
    .catch(() => [] as (string | null)[]);
  return LOCALE_IDS.flatMap((lang) => rows.flatMap((slug) => (slug ? [{ lang, slug }] : [])));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const data = await loadProject(lang, slug);
  if (!data?.project) return {};
  const p = data.project;
  return artistMetadata(lang, (l) => artistProjectPath(l, slug), p.seo, {
    title: `${p.title}${p.subTitle ? ` — ${p.subTitle}` : ""} | Milo Weiler`,
    description: plainExcerpt(pick(p.description, lang), 160),
    image: p.mainImage?.image?.asset?.url,
  });
}

export default async function ArtistProjectPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const data = await loadProject(lang, slug);
  if (!data?.project) notFound();
  const ld = artistProjectJsonLd(lang, slug, data.project);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <ProjectPage
        project={data.project}
        slug={slug}
        neighbours={(data.neighbours ?? []).flatMap((n) => (n.slug ? [{ slug: n.slug, title: n.title ?? "", image: (n.image ?? null) as ArtistImage | null }] : []))}
      />
    </>
  );
}
