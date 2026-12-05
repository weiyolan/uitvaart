import { sanityFetch } from "@/sanity/lib/live";
import { ARTIST_CATEGORY_QUERY, ARTIST_HOME_QUERY, ARTIST_PROJECT_QUERY, ARTIST_SHELL_QUERY } from "@/sanity/lib/queries";
import { artistCategoryBySlug } from "@/lib/artist/categories";

/* Data of the artist chapter. stega off: the copied components split and
   measure text (SplitText), invisible stega characters would break that. */
export const loadShell = (lang: string) => sanityFetch({ query: ARTIST_SHELL_QUERY, params: { lang }, stega: false }).then((r) => r.data);
export const loadHome = (lang: string) => sanityFetch({ query: ARTIST_HOME_QUERY, params: { lang }, stega: false }).then((r) => r.data);
export async function loadCategory(lang: string, category: string) {
  const c = artistCategoryBySlug(category);
  if (!c) return null;
  const { data } = await sanityFetch({ query: ARTIST_CATEGORY_QUERY, params: { lang, category, key: c.key }, stega: false });
  return data?.category ? data : null;
}
export async function loadProject(lang: string, category: string, slug: string) {
  const c = artistCategoryBySlug(category);
  if (!c) return null;
  const { data } = await sanityFetch({ query: ARTIST_PROJECT_QUERY, params: { lang, slug, key: c.key }, stega: false });
  return data?.project ? data : null;
}
