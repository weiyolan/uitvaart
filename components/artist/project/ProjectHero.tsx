"use client";
/* First screen of a project: the cover photo fills the viewport (cover + Sanity hotspot) with a
   small museum label bottom-left (title, then by · discipline · year). Tap → lightbox at photo 1.
   The title rises in once the photo has loaded — after the clicked carousel card (lib/pageTransition)
   has dissolved into it. The top links share the label's type (mono, spaced capitals); hovering
   previous / next floats that project's cover under the cursor (./CursorPeek). */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAppContext } from "../context/ArtistApp";
import SanityImage, { type ArtistImage } from "../SanityImage";
import { photoButtonProps, imageVanityName } from "../lib/a11y";
import { flyToFullscreen, pageReady } from "../lib/pageTransition";
import CursorPeek, { type Peek } from "./CursorPeek";

export type HeroNeighbour = { slug: string; title: string; image: ArtistImage | null };

// Shown anyway after this long (slow network): the label must not wait for the photo forever.
const REVEAL_FALLBACK_MS = 2500;

export default function ProjectHero({
  title,
  subTitle,
  by,
  partnerLink,
  date,
  image,
  alt,
  slug,
  prev,
  next,
  index,
  total,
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
  prev?: HeroNeighbour;
  next?: HeroNeighbour;
  /** 1-based position of this project + number of projects (the "03 / 22" between prev and next). */
  index?: number;
  total?: number;
  onOpen?: () => void;
}) {
  const { t, href, locale } = useAppContext();
  const year = date?.slice(0, 4);
  const [ready, setReady] = useState(false);
  const [peek, setPeek] = useState<Peek>(null);
  // Scrolled past the cover: the fixed project bar gets its dark fade (it sits over photos / text then).
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const check = () => setPastHero(window.scrollY > window.innerHeight * 0.75);
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);
  const peekRef = useRef<HTMLDivElement>(null);

  const reveal = useCallback(() => {
    pageReady().then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!image?.asset) {
      reveal();
      return;
    }
    const id = window.setTimeout(reveal, REVEAL_FALLBACK_MS);
    return () => window.clearTimeout(id);
  }, [image, reveal]);

  // Previous / next: the floating cover grows into the next page, like a carousel card.
  const flyFromPeek = () => {
    const frame = peekRef.current?.querySelector<HTMLElement>("[data-peek-frame][data-active]");
    const img = frame?.querySelector("img");
    if (!frame || !img?.complete || !img.naturalWidth || getComputedStyle(peekRef.current!).opacity === "0") return;
    flyToFullscreen({ from: frame.getBoundingClientRect(), src: img.currentSrc || img.src, position: img.style.objectPosition || "center", radius: 4 });
  };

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
  const label = "font-mono text-[11px] md:text-sm uppercase tracking-[0.14em] text-foreground/85";
  // A hairline that draws under the link text on hover / focus.
  const line =
    "relative after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-px after:bg-current after:origin-left after:scale-x-0 after:transition-transform after:duration-300 group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100";
  const fade = (delay: number) => ({
    opacity: ready ? 1 : 0,
    transform: ready ? "none" : "translateY(8px)",
    transition: `opacity .7s ease ${delay}s, transform .7s cubic-bezier(.22,1,.36,1) ${delay}s`,
  });
  const words = title.split(" ");

  return (
    <section data-project-hero="" data-ready={ready ? "" : undefined} className="relative w-full h-svh min-h-[420px] overflow-hidden bg-background force-dark text-foreground">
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
            onLoad={reveal}
          />
        </div>
      ) : null}
      {/* legibility: soft dark fade at the top (nav, back link) and bottom (label) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

      {/* Back / previous / next: fixed under the navbar, sliding away and back with it while scrolling;
          past the cover a soft dark fade keeps it readable over the photos and text. */}
      <div data-follow-nav="" data-project-bar="" className="fixed z-40 inset-x-0 top-0 pointer-events-none">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[120px] md:h-[150px] bg-gradient-to-b from-black/70 via-black/35 to-transparent transition-opacity duration-500" style={{ opacity: pastHero ? 1 : 0 }} />
      <nav aria-label={t.projectBack} className={`pointer-events-none [&_a]:pointer-events-auto relative mt-[58px] md:mt-[76px] flex items-center justify-between gap-6 px-5 md:px-12 ${label} ${shadow}`} style={fade(0.35)}>
        <Link title={t.projectBack} className="group flex items-center gap-2 w-fit focus:outline-hidden" href={href(`/?p=${encodeURIComponent(slug)}`)}>
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
          <span className={line}>{t.projectBack}</span>
        </Link>
        {prev && next && prev.slug !== slug ? (
          <div className="hidden md:flex items-center gap-6">
            <Link
              title={`${t.projectPrevTitle}: ${prev.title}`}
              className="group flex items-center gap-2 focus:outline-hidden"
              href={href(`/${prev.slug}`)}
              onMouseEnter={() => setPeek("prev")}
              onMouseLeave={() => setPeek(null)}
              onClick={flyFromPeek}
            >
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
              <span className={line}>{t.projectPrev}</span>
            </Link>
            {index && total ? (
              <span className="tabular-nums text-foreground/55" aria-hidden="true">
                {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
            ) : null}
            <Link
              title={`${t.projectNextTitle}: ${next.title}`}
              className="group flex items-center gap-2 focus:outline-hidden"
              href={href(`/${next.slug}`)}
              onMouseEnter={() => setPeek("next")}
              onMouseLeave={() => setPeek(null)}
              onClick={flyFromPeek}
            >
              <span className={line}>{t.projectNext}</span>
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        ) : null}
      </nav>
      </div>
      {prev && next ? <CursorPeek ref={peekRef} active={peek} prev={prev} next={next} /> : null}

      <div className={`pointer-events-none absolute left-5 right-5 md:left-12 md:right-12 bottom-[max(1.5rem,env(safe-area-inset-bottom))] md:bottom-12 ${shadow}`}>
        <h1 className="font-serif text-4xl md:text-7xl leading-[0.95] tracking-tight flex flex-wrap gap-x-[0.25em]" aria-label={title}>
          {words.map((w, i) => [
            // a real space between the words (textContent / copy-paste); not rendered in the flex row
            i > 0 ? " " : null,
            <span key={i} aria-hidden="true" className="inline-flex overflow-hidden pb-[0.3em] -mb-[0.3em]">
              <span
                className="inline-block"
                style={{
                  transform: ready ? "none" : "translateY(110%)",
                  transition: `transform 1s cubic-bezier(.22,1,.36,1) ${0.05 + i * 0.08}s`,
                }}
              >
                {w}
              </span>
            </span>,
          ])}
        </h1>
        <p className={`mt-3 ${label}`} style={fade(0.25 + words.length * 0.08)}>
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
