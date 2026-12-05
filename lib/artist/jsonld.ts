/* schema.org JSON-LD of the artist chapter — ported from the old site's
   src/utils/structuredData.js (same entities, new URLs). */
import type { Graph, ImageObject, Thing } from "schema-dts";
import type { Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/jsonld";
import { artistCategoryPath, artistPath, artistProjectPath, entryPath } from "@/lib/routes";
import { imageVanityName, withVanity } from "@/components/artist/lib/a11y";

export const ARTIST_PERSON_ID = `${SITE_URL}/#milo`;
const WEBSITE_ID = `${SITE_URL}/#artist-website`;
const SAME_AS = ["https://www.instagram.com/miloweiler/", "https://unsplash.com/@miloweiler", "https://www.linkedin.com/in/mwphotography"];
const JOB_TITLE: Record<Locale, string> = { en: "Photographer", fr: "Photographe", nl: "Fotograaf" };
const HOME: Record<Locale, string> = { en: "Home", fr: "Accueil", nl: "Home" };
const url = (p: string) => `${SITE_URL}${p}`;
type L = { en?: string | null; fr?: string | null; nl?: string | null } | null | undefined;
const pick = (o: L, l: Locale) => o?.[l] ?? o?.en ?? o?.nl ?? undefined;

export const graph = (...nodes: (Thing | false | null | undefined)[]): Graph => ({
  "@context": "https://schema.org",
  "@graph": nodes.filter(Boolean) as Graph["@graph"],
});

function person(lang: Locale): Thing {
  return {
    "@type": "Person",
    "@id": ARTIST_PERSON_ID,
    name: "Milo Weiler",
    jobTitle: JOB_TITLE[lang],
    url: SITE_URL,
    sameAs: SAME_AS,
    knowsAbout: ["Set photography", "Portrait photography", "Corporate photography", "Event photography", "Fine art photography"],
  };
}

function website(lang: Locale): Thing {
  return { "@type": "WebSite", "@id": WEBSITE_ID, name: "Milo Weiler — Artist", url: url(artistPath(lang)), inLanguage: ["nl", "en", "fr"], publisher: { "@id": ARTIST_PERSON_ID } };
}

function breadcrumb(lang: Locale, items: { name: string; path: string }[]): Thing {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: HOME[lang], path: entryPath(lang) }, { name: "Artist", path: artistPath(lang) }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: url(it.path),
    })),
  };
}

function imageObject(contentUrl: string, caption?: string): ImageObject {
  return {
    "@type": "ImageObject",
    contentUrl,
    ...(caption ? { caption } : {}),
    creator: { "@id": ARTIST_PERSON_ID },
    creditText: "Milo Weiler",
    copyrightNotice: "© Milo Weiler",
    copyrightHolder: { "@id": ARTIST_PERSON_ID },
  };
}

export function artistHomeJsonLd(lang: Locale, categories: { slug: string | null; name: L }[]) {
  return graph(website(lang), person(lang), {
    "@type": "CollectionPage",
    url: url(artistPath(lang)),
    name: "Milo Weiler — Artist",
    inLanguage: lang,
    isPartOf: { "@id": WEBSITE_ID },
    hasPart: categories.flatMap((c) => (c.slug ? [{ "@type": "CollectionPage" as const, name: pick(c.name, lang), url: url(artistCategoryPath(lang, c.slug)) }] : [])),
  });
}

export function artistCollectionJsonLd(
  lang: Locale,
  category: string,
  name: string,
  description: string | undefined,
  projects: { title: string | null; slug: { current?: string | null } | null }[],
) {
  return graph(
    {
      "@type": "CollectionPage",
      url: url(artistCategoryPath(lang, category)),
      name,
      ...(description ? { description } : {}),
      inLanguage: lang,
      isPartOf: { "@id": WEBSITE_ID },
      author: { "@id": ARTIST_PERSON_ID },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: projects.flatMap((p, i) =>
          p.slug?.current ? [{ "@type": "ListItem" as const, position: i + 1, name: p.title ?? "", url: url(artistProjectPath(lang, category, p.slug.current)) }] : [],
        ),
      },
    },
    breadcrumb(lang, [{ name, path: artistCategoryPath(lang, category) }]),
  );
}

type Img = { alt?: L; image?: { asset?: { url?: string | null } | null } | null } | null | undefined;
export function artistProjectJsonLd(
  lang: Locale,
  category: string,
  categoryName: string,
  slug: string,
  p: { title: string | null; date?: string | null; description?: L; location?: L; by?: string[] | null; seo?: { title?: L } | null; mainImage?: Img; otherImages?: Img[] | null },
) {
  const pageUrl = url(artistProjectPath(lang, category, slug));
  const title = p.title ?? "";
  const photos = [p.mainImage, ...(p.otherImages ?? [])]
    .filter((x) => x?.image?.asset?.url)
    .map((x, i) => imageObject(withVanity(x!.image!.asset!.url!, imageVanityName(slug, i + 1, "milo-weiler-photography")), pick(x!.alt, lang)));
  const description = pick(p.description, lang);
  const location = pick(p.location, lang);
  const by = (p.by ?? []).filter(Boolean);
  return graph(
    {
      "@type": "CreativeWork",
      "@id": `${pageUrl}#work`,
      url: pageUrl,
      name: title,
      headline: pick(p.seo?.title, lang) || title,
      ...(description ? { description } : {}),
      inLanguage: lang,
      isPartOf: { "@id": WEBSITE_ID },
      ...(photos[0] ? { thumbnailUrl: `${p.mainImage?.image?.asset?.url}?w=1200` } : {}),
      image: photos,
      ...(p.date ? { dateCreated: p.date } : {}),
      creator: { "@id": ARTIST_PERSON_ID },
      copyrightHolder: { "@id": ARTIST_PERSON_ID },
      ...(location ? { contentLocation: { "@type": "Place", name: location } } : {}),
      ...(by.length ? { contributor: by.map((name) => ({ "@type": "Organization" as const, name })) } : {}),
    },
    breadcrumb(lang, [
      { name: categoryName, path: artistCategoryPath(lang, category) },
      { name: title, path: artistProjectPath(lang, category, slug) },
    ]),
  );
}

/** Inline-safe JSON for a <script type="application/ld+json">. */
export const jsonLdHtml = (g: Graph) => JSON.stringify(g).replace(/</g, "\\u003c");
