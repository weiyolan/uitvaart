"use client";
/* Grid + lightbox of the project page. Reads `?photo=N` (useSearchParams), so ProjectPage
   wraps it in <Suspense>: everything around it stays statically rendered. */
import { useEffect, useMemo } from "react";
import ProjectGrid, { type GridImage } from "../ProjectGrid";
import ProjectCarousel from "../ProjectCarousel";
import type { ArtistImage } from "../SanityImage";
import { useLightbox } from "./useLightbox";

export type GalleryProject = {
  title: string;
  date?: string | null;
  gridCols?: { lg?: number; sm?: number } | null;
  mainImage: { image: ArtistImage | null } | null;
  otherImages: GridImage[];
};

/** `onReady` hands the lightbox opener up, so the hero (outside this Suspense boundary) can open photo 1. */
export default function ProjectGallery({ project, slug, onReady }: { project: GalleryProject; slug: string; onReady?: (openAt: (i: number) => void) => void }) {
  const images = useMemo(() => [project.mainImage?.image ?? {}, ...project.otherImages.map((o) => o.image ?? {})] as ArtistImage[], [project]);
  const lb = useLightbox(images.length);
  const { openAt } = lb;
  useEffect(() => onReady?.(openAt), [onReady, openAt]);
  return (
    <>
      <ProjectCarousel
        title={project.title}
        date={project.date}
        images={images}
        open={lb.open}
        visibleItem={lb.visibleItem}
        prevVisibility={lb.prev}
        nextVisibility={lb.next}
        handleVisibility={lb.goTo}
        closeModal={lb.close}
        onDragActiveChange={lb.setDragActive}
        onZoomActiveChange={lb.setZoomActive}
      />
      <ProjectGrid project={project} vanityBase={slug} onImageClick={(i) => lb.openAt(i + 1)} />
    </>
  );
}
