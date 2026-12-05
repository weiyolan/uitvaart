"use client";
/* STUB — replaced by the port of old src/pages/index.js (category carousel). */
import type { ARTIST_HOME_QUERY_RESULT } from "@/sanity/types";
export type HomeCategory = NonNullable<ARTIST_HOME_QUERY_RESULT>["categories"][number];
export function ArtistHome({ categories }: { categories: HomeCategory[] }) {
  return <main>{categories.map((c) => <p key={c.slug}>{c.name?.en}</p>)}</main>;
}
