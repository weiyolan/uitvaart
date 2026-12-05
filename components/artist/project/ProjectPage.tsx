"use client";
/* Port of the old src/pages/[category]/[slug].js (SEO / static props live in the route). */
import { Suspense } from "react";
import type { ARTIST_PROJECT_QUERY_RESULT } from "@/sanity/types";
import { useAppContext } from "../context/ArtistApp";
import Layout from "../Layout";
import Footer from "../shell/Footer";
import ProjectGrid, { type GridImage } from "../ProjectGrid";
import ProjectHeader from "./ProjectHeader";
import ProjectDetails from "./ProjectDetails";
import ProjectGallery, { type GalleryProject } from "./ProjectGallery";

export type ArtistProject = NonNullable<NonNullable<ARTIST_PROJECT_QUERY_RESULT>["project"]>;

export function ProjectPage({ project, slug, slugs, category }: { project: ArtistProject; slug: string; slugs: string[]; category: string }) {
  // key: a different project always starts with a fresh lightbox / scroll-fades
  return <ProjectBody key={slug} project={project} slug={slug} slugs={slugs} category={category} />;
}

function ProjectBody({ project, slug, slugs, category }: { project: ArtistProject; slug: string; slugs: string[]; category: string }) {
  const { locale } = useAppContext();
  const at = slugs.indexOf(slug);
  const prevSlug = slugs[at <= 0 ? slugs.length - 1 : at - 1] ?? slug;
  const nextSlug = slugs[at === slugs.length - 1 ? 0 : at + 1] ?? slug;
  const otherImages = (project.otherImages ?? []) as GridImage[];
  const gallery = { title: project.title ?? "", date: project.date, gridCols: project.gridCols, mainImage: project.mainImage as GalleryProject["mainImage"], otherImages };

  return (
    <main id="main" tabIndex={-1} className="focus:outline-hidden w-full relative transition-colors duration-700 min-h-screen flex flex-col  text-foreground bg-background">
      <Layout cardSection className="relative w-full h-full flex flex-col flex-1 gap-6 md:gap-8 px-6 mt-12">
        <div className="relative w-full flex flex-col flex-1 gap-6 md:gap-8 max-w-7xl mx-auto">
          <ProjectHeader title={project.title ?? ""} subTitle={project.subTitle} by={project.by?.[0]} partnerLink={project.partnerLink} category={category} prevSlug={prevSlug} nextSlug={nextSlug} />
          <ProjectDetails
            credits={{
              date: project.date,
              location: project.location?.[locale] ?? "",
              album: project.album,
              directed: project.directed,
              produced: project.produced,
              designed: project.designed,
              created: project.created,
              developed: project.developed,
              commissioned: project.commissioned,
              artist: project.artist,
            }}
            description={project.description?.[locale] ?? ""}
          />
        </div>
        {/* useSearchParams (?photo=N) lives below this boundary; the fallback is the plain grid, so the static HTML still has every photo */}
        <Suspense fallback={<ProjectGrid project={{ otherImages, gridCols: project.gridCols }} vanityBase={slug} />}>
          <ProjectGallery project={gallery} slug={slug} />
        </Suspense>
      </Layout>

      <Footer className="relative mt-24" noMotion noMargin />
    </main>
  );
}
