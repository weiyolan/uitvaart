"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import SanityImage, { type ArtistImage } from "./SanityImage";
import { useAppContext } from "./context/ArtistApp";
import { formatCredits } from "./lib/formatCredits";
import { cursorViewLabel } from "./Cursor";
import { gsap, ScrollTrigger, useGSAP } from "./lib/gsap";
import type { ListProject } from "./CategoryPage";

void ScrollTrigger; // registered in lib/gsap

export default function ProjectRow({
  project,
  index,
  categorySlug,
  onMouseEnter,
  onMouseLeave,
}: {
  project: ListProject;
  index: number;
  categorySlug: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const { locale, href, t } = useAppContext();
  const [loaded, setLoaded] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (loaded && rowRef.current) {
        gsap.to(rowRef.current, {
          opacity: 1,
          duration: 0.5,
          ease: "expo.out",
          scrollTrigger: {
            scroller: window,
            trigger: rowRef.current,
            start: "+=10% bottom",
            end: "90% top",
            toggleActions: "play reverse play reverse",
            invalidateOnRefresh: true,
          },
        });
      }
    },
    { scope: rowRef, dependencies: [loaded] },
  );

  const isEven = index % 2 === 0;
  const year = project.date?.slice(0, 4);
  const credits = formatCredits(project.by);
  const description = project.description?.[locale];

  return (
    <div onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      <Link href={href(`/${categorySlug}/${project.slug?.current}`)} data-cursor-label={cursorViewLabel(locale)}>
        <div ref={rowRef} className={`opacity-0 flex flex-col ${isEven ? "md:flex-row" : "md:flex-row-reverse"} cursor-pointer py-8`}>
          {/* Image side */}
          <div className="relative w-full md:w-1/2 h-[280px] sm:h-[300px] md:h-[360px] lg:h-[420px] xl:h-[480px] overflow-hidden">
            <SanityImage
              fill
              absolute
              blur
              sizes="(max-width: 768px) 100vw, 50vw"
              containerClass="rounded-none"
              image={project.mainImage?.image as ArtistImage}
              alt={project.mainImage?.alt?.[locale] ?? undefined}
              onLoad={() => setLoaded(true)}
            />
            {/* Gradient overlay for text readability */}
            <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-black/20 pointer-events-none z-[1]" />

            {/* Year overlay */}
            {year && <span className="absolute top-3 left-3 font-mono text-xs text-foreground z-[2]">{year}</span>}

            {/* Credits overlay */}
            {credits && (
              <span className="absolute bottom-3 left-3 right-3 font-mono text-xs text-foreground z-[2]">
                {t.listBy} {credits}
              </span>
            )}
          </div>

          {/* Text side */}
          <div className="w-full md:w-1/2 flex flex-col justify-center px-6 py-6 md:px-10 lg:px-14">
            <h2 className="font-serif text-2xl md:text-3xl lg:text-4xl">{project.title}</h2>
            {project.subTitle && <span className="font-mono text-sm opacity-70 mt-1">({project.subTitle})</span>}
            {description && <p className="font-sans text-sm md:text-base line-clamp-4 opacity-80 mt-4">{description}</p>}
          </div>
        </div>
      </Link>
    </div>
  );
}
