import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/live";
import { ENTRY_FALLBACK_PHOTO_QUERY, ENTRY_QUERY, OG_FALLBACK_QUERY, SETTINGS_SEO_QUERY } from "@/sanity/lib/queries";
import { SITE_NAME, pageMetadata } from "@/lib/seo";
import { urlFor } from "@/sanity/lib/image";
import { isLocale, type Locale } from "@/lib/i18n";
import { artistPath, corporatePath, entryPath, homePath, type Site } from "@/lib/routes";
import { artistFonts } from "@/components/artist/fonts";
import { ENTRY_DEFAULTS, type EntrySideText } from "@/lib/entry-content";
import { corporateFonts, ebGaramond } from "@/lib/fonts";
import { Switcher, type SwitcherSide } from "@/components/entry/Switcher";
import type { ENTRY_QUERY_RESULT } from "@/sanity/types";
import { JsonLd } from "@/components/shared/JsonLd";
import { entryJsonLd, websiteJsonLd } from "@/lib/jsonld";
import "@/components/entry/switcher.css";

type PageProps = { params: Promise<{ lang: string }> };

const pick = (value: string | null | undefined, fallback: string) => (value && value.trim() ? value : fallback);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const [{ data }, { data: site }, { data: og }] = await Promise.all([
    sanityFetch({ query: ENTRY_QUERY, params: { lang }, stega: false }),
    sanityFetch({ query: SETTINGS_SEO_QUERY, params: { lang }, stega: false }),
    sanityFetch({ query: OG_FALLBACK_QUERY, params: { lang }, stega: false }),
  ]);
  const fb = og?.settings?.url ? og.settings : og?.private;
  return pageMetadata({
    lang,
    path: entryPath,
    title: pick(data?.seo.title, site?.title ?? SITE_NAME),
    description: pick(data?.seo.description, site?.description || ENTRY_DEFAULTS[lang].heading),
    image: data?.seo.ogImage || fb?.url,
    imageAlt: data?.seo.ogImage ? undefined : fb?.alt,
    noIndex: data?.seo.noIndex,
    type: "profile",
  });
}

type Photo = NonNullable<NonNullable<ENTRY_QUERY_RESULT>["privateSide"]>["photo"];

async function loadEntry(lang: Locale) {
  const [{ data: page }, { data: fallback }] = await Promise.all([
    sanityFetch({ query: ENTRY_QUERY, params: { lang } }),
    sanityFetch({ query: ENTRY_FALLBACK_PHOTO_QUERY, params: { lang } }),
  ]);
  return { page, fallback };
}

/** `focus`: where the subject is when the photo has no hotspot set in the Studio. */
/* The fallback photos' subjects: the held hands, the speaker's face. */
const FOCUS = { private: "50% 55%", artist: "50% 40%", corporate: "54% 26%" };

function photoImage(photo: Photo | null | undefined, focus?: string) {
  if (!photo?.asset) return null;
  const h = photo.hotspot;
  return {
    src: urlFor(photo).width(2400).fit("max").auto("format").url(),
    alt: photo.alt,
    position: h?.x != null && h?.y != null ? `${Math.round(h.x * 100)}% ${Math.round(h.y * 100)}%` : focus,
    blur: photo.asset.metadata?.lqip ?? undefined,
  };
}

export default async function EntryPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { page, fallback } = await loadEntry(lang);
  const d = ENTRY_DEFAULTS[lang];

  const text = (site: Site, cms: Partial<EntrySideText> | null | undefined): EntrySideText => ({
    overline: pick(cms?.overline, d.sides[site].overline),
    title: pick(cms?.title, d.sides[site].title),
    line: pick(cms?.line, d.sides[site].line),
    cta: pick(cms?.cta, d.sides[site].cta),
  });

  const sides: SwitcherSide[] = [
    {
      site: "private",
      href: homePath(lang),
      ...text("private", page?.privateSide),
      image: photoImage(page?.privateSide?.photo) ?? photoImage(fallback?.private, FOCUS.private) ?? photoImage(fallback?.corporate, FOCUS.corporate) ?? { src: "", alt: "" },
    },
    {
      site: "artist",
      href: artistPath(lang),
      ...text("artist", page?.artistSide),
      image: photoImage(page?.artistSide?.photo) ?? photoImage(fallback?.artist, FOCUS.artist) ?? photoImage(fallback?.private, FOCUS.private) ?? { src: "", alt: "" },
    },
    {
      site: "corporate",
      href: corporatePath(lang),
      ...text("corporate", page?.corporateSide),
      image: photoImage(page?.corporateSide?.photo) ?? photoImage(fallback?.corporate, FOCUS.corporate) ?? photoImage(fallback?.private, FOCUS.private) ?? { src: "", alt: "" },
    },
  ];

  return (
    <div className={`sw-root ${ebGaramond.variable} ${corporateFonts} ${artistFonts}`}>
      <JsonLd data={entryJsonLd(lang)} />
      <JsonLd data={websiteJsonLd(lang)} />
      <Switcher
        lang={lang}
        heading={pick(page?.heading, d.heading)}
        centerWord={pick(page?.centerWord, d.centerWord)}
        lastVisitedLabel={pick(page?.lastVisited, d.lastVisited)}
        sides={sides}
      />
    </div>
  );
}
