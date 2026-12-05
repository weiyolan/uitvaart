"use client";
/* STUB — replaced by the port of old src/pages/[category]/index.js. */
import type { ARTIST_CATEGORY_QUERY_RESULT } from "@/sanity/types";
export type ListProject = NonNullable<ARTIST_CATEGORY_QUERY_RESULT>["projects"][number];
export function CategoryPage({ category, projects }: { category: string; projects: ListProject[] }) {
  return <main data-category={category}>{projects.map((p) => <p key={p.slug?.current}>{p.title}</p>)}</main>;
}
