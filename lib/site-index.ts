import { client } from "@/sanity/lib/client";
import { SITEMAP_QUERY } from "@/sanity/lib/queries";
import type { SITEMAP_QUERY_RESULT } from "@/sanity/types";

/* One published-content read shared by sitemap.xml and llms.txt (build time). */
export async function loadSiteIndex(): Promise<SITEMAP_QUERY_RESULT | null> {
  return client
    .withConfig({ useCdn: false, stega: false, perspective: "published" })
    .fetch(SITEMAP_QUERY)
    .catch(() => null);
}

/** Newest of the given ISO dates (undefined when none). */
export function latest(...dates: (string | null | undefined)[]): Date | undefined {
  const t = dates.filter((d): d is string => !!d).map((d) => Date.parse(d)).filter((n) => !Number.isNaN(n));
  return t.length ? new Date(Math.max(...t)) : undefined;
}
