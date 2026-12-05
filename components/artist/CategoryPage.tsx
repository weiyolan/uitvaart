"use client";
/* Port of the old src/pages/[category]/index.js (minus Head/SEO/JSON-LD: the route does metadata). */
import React, { useState } from "react";
import Link from "next/link";
import type { ARTIST_CATEGORY_QUERY_RESULT } from "@/sanity/types";
import { useAppContext } from "./context/ArtistApp";
import ProjectRow from "./ProjectRow";
import Layout from "./Layout";
import GalleryTitle from "./GalleryTitle";
import Footer2 from "./shell/Footer";

export type ListProject = NonNullable<ARTIST_CATEGORY_QUERY_RESULT>["projects"][number];

export function CategoryPage({ category, projects }: { category: string; projects: ListProject[] }) {
  const { href, categories, categoryLabels, categoryShortLabels, categoryDescriptions, t } = useAppContext();
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  const label = categoryLabels?.[category] || category;
  // Category text from Studio (Category Names → Description): gives Google words to match on the gallery page.
  const intro = categoryDescriptions?.[category] || "";
  const visibleSlugs = categories.map((c) => c.slug).filter((s): s is string => !!s);

  return (
    <main id="main" tabIndex={-1} className={`w-full min-h-screen flex flex-col bg-background text-foreground`}>
      <Layout className="relative pt-12 lg:px-16 xl:px-24 max-w-full mb-12 flex-1">
        <GalleryTitle h1 className="">
          {label}
        </GalleryTitle>

        <nav aria-label={t.homeGalleries} className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-sm mb-12 mt-24">
          {visibleSlugs.map((slug, i) => (
            <React.Fragment key={slug}>
              {i > 0 && (
                <span aria-hidden="true" className="opacity-60 select-none">
                  |
                </span>
              )}
              <Link
                href={href(`/${slug}`)}
                aria-current={slug === category ? "page" : undefined}
                className={`${slug === category ? "font-semibold" : "font-normal opacity-75 hover:opacity-100"} transition-opacity`}
              >
                <span className="sm:hidden">{categoryShortLabels?.[slug] || slug}</span>
                <span className="hidden sm:inline">{categoryLabels?.[slug] || slug}</span>
              </Link>
            </React.Fragment>
          ))}
        </nav>

        {intro ? <p className="font-sans text-base leading-relaxed max-w-2xl -mt-4 mb-12 whitespace-pre-line">{intro}</p> : null}

        <div className="galleryPage w-full mx-auto relative flex flex-col">
          {projects.map((project, i) => (
            <React.Fragment key={project.slug?.current || i}>
              <div className={`h-px bg-foreground transition-opacity duration-300 ${hoveredRow === i || hoveredRow === i - 1 ? "opacity-100" : "opacity-0"}`} />
              <ProjectRow project={project} index={i} categorySlug={category} onMouseEnter={() => setHoveredRow(i)} onMouseLeave={() => setHoveredRow(null)} />
            </React.Fragment>
          ))}
          <div className={`h-px bg-foreground transition-opacity duration-300 ${hoveredRow === projects.length - 1 ? "opacity-100" : "opacity-0"}`} />
        </div>
      </Layout>

      <Footer2 className="relative" noMotion noMargin />
    </main>
  );
}
