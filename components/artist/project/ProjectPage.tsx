"use client";
/* Project page, photo first: full-screen cover + label → the photos → about + credits → next project.
   (SEO / static props live in the route.) */
import { Suspense, useCallback, useRef } from "react";
import type { ARTIST_PROJECT_QUERY_RESULT } from "@/sanity/types";
import { useAppContext } from "../context/ArtistApp";
import ProjectGrid, { type GridImage } from "../ProjectGrid";
import type { ArtistImage } from "../SanityImage";
import ProjectHero from "./ProjectHero";
import ProjectDetails from "./ProjectDetails";
import ProjectGallery, { type GalleryProject } from "./ProjectGallery";
import NextProject from "./NextProject";

type Data = NonNullable<ARTIST_PROJECT_QUERY_RESULT>;
export type ArtistProject = NonNullable<Data["project"]>;
export type Neighbour = { slug: string; title: string; image: ArtistImage | null };

export function ProjectPage({ project, slug, neighbours }: { project: ArtistProject; slug: string; neighbours: Neighbour[] }) {
  // key: a different project always starts with a fresh lightbox / scroll-fades
  return <ProjectBody key={slug} project={project} slug={slug} neighbours={neighbours} />;
}

function ProjectBody({ project, slug, neighbours }: { project: ArtistProject; slug: string; neighbours: Neighbour[] }) {
  const { locale } = useAppContext();
  const at = neighbours.findIndex((n) => n.slug === slug);
  const n = neighbours.length;
  const prev = n ? neighbours[(at - 1 + n) % n] : undefined;
  const next = n ? neighbours[(at + 1) % n] : undefined;
  const otherImages = (project.otherImages ?? []) as GridImage[];
  const mainImage = project.mainImage as GalleryProject["mainImage"];
  const gallery = { title: project.title ?? "", date: project.date, gridCols: project.gridCols, mainImage, otherImages };
  const openRef = useRef<((i: number) => void) | null>(null);
  const onReady = useCallback((openAt: (i: number) => void) => {
    openRef.current = openAt;
  }, []);

  return (
    <main id="main" tabIndex={-1} className="focus:outline-hidden w-full relative min-h-screen flex flex-col text-foreground bg-background">
      <ProjectHero
        title={project.title ?? ""}
        subTitle={project.subTitle}
        by={project.by?.[0]}
        partnerLink={project.partnerLink}
        date={project.date}
        image={mainImage?.image ?? null}
        alt={project.mainImage?.alt?.[locale]}
        slug={slug}
        prev={prev}
        next={next}
        index={at >= 0 ? at + 1 : undefined}
        total={n || undefined}
        onOpen={() => openRef.current?.(0)}
      />
      {/* photos: edge to edge on phones, Milo's Studio grid from 648px */}
      <div className="w-full mt-[3px] min-[648px]:mt-3 min-[648px]:px-3 lg:px-6">
        {/* useSearchParams (?photo=N) lives below this boundary; the fallback is the plain grid, so the static HTML still has every photo */}
        <Suspense fallback={<ProjectGrid project={{ otherImages, gridCols: project.gridCols }} vanityBase={slug} />}>
          <ProjectGallery project={gallery} slug={slug} onReady={onReady} />
        </Suspense>
      </div>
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
      {next && next.slug !== slug ? <NextProject slug={next.slug} title={next.title} image={next.image} /> : null}
    </main>
  );
}
