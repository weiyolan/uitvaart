"use client";
/* STUB — replaced by the port of old src/pages/[category]/[slug].js. */
import type { ARTIST_PROJECT_QUERY_RESULT } from "@/sanity/types";
export type ArtistProject = NonNullable<NonNullable<ARTIST_PROJECT_QUERY_RESULT>["project"]>;
export function ProjectPage({ project, slug, slugs, category }: { project: ArtistProject; slug: string; slugs: string[]; category: string }) {
  return <main data-category={category} data-slug={slug} data-n={slugs.length}>{project.title}</main>;
}
