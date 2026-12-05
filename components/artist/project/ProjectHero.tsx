"use client";
/* First screen of a project: the cover photo fills the viewport (cover + Sanity hotspot) with a
   small museum label bottom-left (title, then by · discipline · year). Tap → lightbox at photo 1. */
import Link from "next/link";
import { IoArrowBack } from "react-icons/io5";
import { AiFillCaretLeft, AiFillCaretRight } from "react-icons/ai";
import { useAppContext } from "../context/ArtistApp";
import SanityImage, { type ArtistImage } from "../SanityImage";
import { photoButtonProps, imageVanityName } from "../lib/a11y";

export default function ProjectHero({
  title,
  subTitle,
  by,
  partnerLink,
  date,
  image,
  alt,
  slug,
  prevSlug,
  nextSlug,
  onOpen,
}: {
  title: string;
  subTitle?: string | null;
  by?: string | null;
  partnerLink?: string | null;
  date?: string | null;
  image: ArtistImage | null;
  alt?: string | null;
  slug: string;
  prevSlug: string;
  nextSlug: string;
  onOpen?: () => void;
}) {
  const { t, href, locale } = useAppContext();
  const year = date?.slice(0, 4);
  const byNode = by ? (
    partnerLink ? (
      <a className="pointer-events-auto underline-offset-4 hover:underline" title={t.projectVisit} target="_blank" rel="noopener noreferrer" href={partnerLink}>
        {by}
      </a>
    ) : (
      by
    )
  ) : null;
  const parts = [byNode, subTitle, year].filter(Boolean);
  const shadow = "[text-shadow:0_1px_12px_rgb(0_0_0/0.55)]";
  return (
    <section data-project-hero="" className="relative w-full h-svh min-h-[420px] overflow-hidden bg-background force-dark text-foreground">
      {image?.asset ? (
        <div {...photoButtonProps({ onClick: onOpen, locale, index: 1, alt: alt || title })} className="absolute inset-0 cursor-pointer">
          <SanityImage
            fill
            blur
            priority
            image={image}
            sizes="100vw"
            containerClass="rounded-none"
            alt={alt || title}
            vanity={imageVanityName(slug, 1, "milo-weiler-photography")}
          />
        </div>
      ) : null}
      {/* legibility: soft dark fade at the top (nav, back link) and bottom (label) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

      <nav className={`absolute left-0 right-0 top-[58px] md:top-[76px] flex gap-8 px-5 md:px-12 font-mono text-xs md:text-sm ${shadow}`}>
        <Link title={t.projectBack} className="group flex items-center gap-1.5 w-fit" href={href(`/?p=${encodeURIComponent(slug)}`)}>
          <IoArrowBack aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1" />
          <span>{t.projectBack}</span>
        </Link>
        <Link title={t.projectPrevTitle} className="hidden md:flex group items-center gap-1 w-fit" href={href(`/${prevSlug}`)}>
          <AiFillCaretLeft aria-hidden="true" className="fill-foreground w-3 h-3 transition-transform group-hover:-translate-x-1" />
          <span>{t.projectPrev}</span>
        </Link>
        <Link title={t.projectNextTitle} className="hidden md:flex group items-center gap-1 w-fit" href={href(`/${nextSlug}`)}>
          <span>{t.projectNext}</span>
          <AiFillCaretRight aria-hidden="true" className="fill-foreground w-3 h-3 transition-transform group-hover:translate-x-1" />
        </Link>
      </nav>

      <div className={`pointer-events-none absolute left-5 right-5 md:left-12 md:right-12 bottom-[max(1.5rem,env(safe-area-inset-bottom))] md:bottom-12 ${shadow}`}>
        <h1 className="font-serif text-4xl md:text-7xl leading-[0.95] tracking-tight">{title}</h1>
        <p className="mt-3 font-mono text-[11px] md:text-sm uppercase tracking-[0.14em] text-foreground/85">
          {parts.map((part, i) => (
            <span key={i}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              {part}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
