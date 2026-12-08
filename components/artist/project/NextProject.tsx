"use client";
/* End of a project page: a full-width card with the next project's cover, so a visitor keeps going. */
import Link from "next/link";
import { useAppContext } from "../context/ArtistApp";
import SanityImage, { type ArtistImage } from "../SanityImage";
import { flyToFullscreen } from "../lib/pageTransition";

export default function NextProject({ slug, title, image }: { slug: string; title: string; image: ArtistImage | null }) {
  const { t, href } = useAppContext();
  return (
    <Link
      href={href(`/${slug}`)}
      // The card's photo grows to the full screen while the next project loads.
      onClick={(e) => {
        const img = e.currentTarget.querySelector("img");
        if (img?.complete && img.naturalWidth) flyToFullscreen({ from: e.currentTarget.getBoundingClientRect(), src: img.currentSrc || img.src, position: img.style.objectPosition || "center", radius: 0 });
      }}
      data-next-project="" className="group relative block w-full h-[38svh] min-h-[220px] md:h-[55vh] overflow-hidden mt-10 md:mt-16 force-dark text-foreground">
      {image?.asset ? (
        <SanityImage fill image={image} sizes="100vw" containerClass="rounded-none" className="transition-transform duration-700 group-hover:scale-[1.03]" alt="" />
      ) : null}
      <div aria-hidden="true" className="absolute inset-0 bg-black/45 transition-colors duration-500 group-hover:bg-black/30" />
      <span className="absolute left-5 bottom-6 md:left-12 md:bottom-12 [text-shadow:0_1px_12px_rgb(0_0_0/0.55)]">
        <span className="block font-mono text-[11px] md:text-sm uppercase tracking-[0.18em] text-foreground/80">{t.projectNextCard} →</span>
        <span className="block mt-2 font-serif text-3xl md:text-6xl leading-none tracking-tight">{title}</span>
      </span>
    </Link>
  );
}
