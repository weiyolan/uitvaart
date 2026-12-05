import { sanityFetch } from "@/sanity/lib/live";
import { ARTIST_HOME_QUERY, ARTIST_PROJECT_QUERY, ARTIST_SHELL_QUERY } from "@/sanity/lib/queries";

/* Data of the artist chapter. stega off: the copied components split and
   measure text (SplitText), invisible stega characters would break that. */
export const loadShell = (lang: string) => sanityFetch({ query: ARTIST_SHELL_QUERY, params: { lang }, stega: false }).then((r) => r.data);
export const loadHome = (lang: string) => sanityFetch({ query: ARTIST_HOME_QUERY, params: { lang }, stega: false }).then((r) => r.data);
export async function loadProject(lang: string, slug: string) {
  const { data } = await sanityFetch({ query: ARTIST_PROJECT_QUERY, params: { lang, slug }, stega: false });
  return data?.project ? data : null;
}
