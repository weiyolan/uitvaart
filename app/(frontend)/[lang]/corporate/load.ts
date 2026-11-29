/* Shared by the corporate home and the case pages. */
import { sanityFetch } from "@/sanity/lib/live";
import { CORPORATE_QUERY } from "@/sanity/lib/queries";
import type { Locale } from "@/lib/i18n";
import { corporatePath, entryPath, homePath } from "@/lib/routes";
import { contentFromSanity } from "@/components/corporate/content/from-sanity";

export async function loadCorporate(lang: Locale) {
  // stega off: components compare and split these strings; invisible markers would break them.
  const { data } = await sanityFetch({ query: CORPORATE_QUERY, params: { lang }, stega: false });
  const content = contentFromSanity(data, lang, {
    private: homePath(lang),
    entry: entryPath(lang),
    lang: { en: corporatePath("en"), nl: corporatePath("nl"), fr: corporatePath("fr") },
  });
  return { data, content, key: hash(JSON.stringify(content)) };
}

/* Content fingerprint: CorporateSite is keyed by it, so live/draft updates remount the site. */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export const CORPORATE_TITLE = "Corporate & Event Photographer in Brussels | Milo Weiler";
export const CORPORATE_DESCRIPTION =
  "Corporate and event photographer in Brussels and Antwerp. Conferences, summits and brand events across Belgium and Europe, with same-evening highlights and next-day galleries.";
