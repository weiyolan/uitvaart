"use client";
import { forwardRef, useRef, useCallback, useEffect, useState } from "react";
import { gsap, SplitText, useGSAP } from "../lib/gsap";
import { imageProps, type ArtistImage } from "../SanityImage";
import sanityImageLoader from "@/lib/sanity-image-loader";
import { cursorViewLabel } from "../Cursor";
import { useAppContext } from "../context/ArtistApp";

type Props = {
  label: string;
  /** Discipline line above the title ("music video"). */
  kicker?: string;
  description?: string;
  image: ArtistImage;
  alt?: string;
  /** Number of photos in the project. */
  count: number;
  /** Mount the full image (cards near the front); otherwise only the lqip placeholder. */
  mountImage: boolean;
  /** First front card on load: fetch the image with high priority. */
  eager?: boolean;
  year?: string;
  index: number;
  /** Open the project (the carousel remembers this card for the back button). */
  onOpen: () => void;
  isFront: boolean;
  titleVisible: boolean;
  mobileDescriptionTop: number | null;
  onTransitionClick?: unknown;
  /** Rendered card width (px): picks the image size. */
  cardWidth: number;
};

// Widths offered to the browser. Capped at 2000 px: a carousel card never needs a 4K scan, and
// several cards are decoded and composited at once (this was what made the stack stutter).
const CARD_WIDTHS = [480, 800, 1200, 1600, 2000];

const CarouselCard = forwardRef<HTMLDivElement, Props>(function CarouselCard({
  label,
  kicker,
  description,
  image,
  alt,
  count,
  mountImage,
  eager = false,
  year,
  index,
  onOpen,
  isFront,
  titleVisible,
  mobileDescriptionTop,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onTransitionClick,
  cardWidth,
}, ref) {
  const { locale, t } = useAppContext()
  const localRef = useRef<HTMLDivElement | null>(null)
  const setRefs = useCallback((el: HTMLDivElement | null) => {
    localRef.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }, [ref])

  const showTitle = isFront && titleVisible

  // ---- Line-by-line description reveal (front card) ----
  const pRef = useRef<HTMLParagraphElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const descWrapRef = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const showTitleRef = useRef(showTitle)
  const [reduced] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  // Hold the description back until the title's word-reveal is nearly done: start ~0.15s before it finishes.
  // Mirrors the title's per-word CSS timing (delay 0.1 + wi*0.1, duration 0.5s) across label.split(' ').
  const titleWords = label ? label.split(' ').length : 1
  const descStart = Math.max(0, 0.6 + 0.1 * Math.max(0, titleWords - 1) - 0.3)

  // Hide the description until SplitText has built the lines (the line + bar tweens drive visibility after).
  useGSAP(() => {
    if (reduced || !description) return
    if (pRef.current) gsap.set(pRef.current, { autoAlpha: 0 })
    if (barRef.current) gsap.set(barRef.current, { scaleY: 0, transformOrigin: 'top' })
  }, { dependencies: [reduced, description] })

  // Split the description into lines and build a paused, staggered rise + accent-bar draw.
  useGSAP((_ctx, contextSafe) => {
    if (reduced || !description) return
    const p = pRef.current
    if (!p || !contextSafe) return
    let cancelled = false
    const applyReveal = () => {
      const tl = tlRef.current
      if (!tl) return
      if (showTitleRef.current) tl.play(0)
      else tl.pause(0)
    }
    const build = contextSafe(() => {
      if (cancelled || !pRef.current) return
      SplitText.create(p, {
        type: 'lines',
        // Lines keep whole words, so screen readers read them fine; the default aria-label on <p> is invalid ARIA.
        aria: 'none',
        autoSplit: true,
        linesClass: 'cc-desc-line',
        onSplit(self: { lines: Element[] }) {
          // Subtle reveal: lines softly fade up a touch; the left accent bar draws top→bottom alongside.
          if (tlRef.current) tlRef.current.kill() // drop the prior tl on autoSplit rebuild
          const lines = self.lines
          const LINES_START = 0.2
          const LINE_DUR = 0.7
          const STAGGER = 0.09
          // Match the bar draw to when the last line settles, so they finish together.
          const barDur = LINES_START - 0.3 + LINE_DUR + STAGGER * Math.max(0, lines.length - 1)
          const tl = gsap.timeline({ paused: true })
          tl.to(barRef.current, { scaleY: 1, duration: barDur, ease: 'power1.out' }, descStart)
            .from(lines, {
              yPercent: 30,
              autoAlpha: 0,
              stagger: STAGGER,
              duration: LINE_DUR,
              ease: 'power1.out',
            }, descStart + LINES_START)
          tlRef.current = tl
          gsap.set(p, { autoAlpha: 1 }) // container visible; lines + bar animate from hidden
          applyReveal()
          return tl // autoSplit reverts this tl + rebuilds on resize / font-swap
        },
      })
    })
    document.fonts.ready.then(build)
    return () => {
      cancelled = true
      if (tlRef.current) tlRef.current.kill()
      tlRef.current = null
    }
  }, { scope: descWrapRef, dependencies: [reduced, description, descStart] })

  // Play / reset the reveal as this card enters or leaves the front position.
  useEffect(() => {
    showTitleRef.current = showTitle
    if (reduced) return
    const tl = tlRef.current
    if (!tl) return
    if (showTitle) tl.play(0)
    else tl.pause(0)
  }, [showTitle, reduced])

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    if (!isFront) return
    onOpen()
  }

  // Cover-fit source: a landscape wider than 16:9 is fitted on the card's height, so it needs more width.
  const { src: base, width: iw, height: ih } = imageProps(image)
  const need = Math.round(cardWidth * Math.max(1, (iw / ih) / (16 / 9)))
  const srcSet = base ? CARD_WIDTHS.map((w) => `${sanityImageLoader({ src: base, width: w, quality: 75 })} ${w}w`).join(', ') : ''
  const hotspot = image.hotspot
  const position = hotspot ? `${(hotspot.x ?? 0.5) * 100}% ${(hotspot.y ?? 0.5) * 100}%` : 'center'
  const lqip = image.asset?.metadata?.lqip

  return (
    <div
      ref={setRefs}
      data-transition={isFront ? 'front-card' : 'non-front-card'}
      className="absolute inset-0 cursor-pointer"
      style={{ opacity: 0, visibility: 'hidden', backfaceVisibility: 'hidden', willChange: 'transform' }}
    >
      <a
        onClick={handleClick}
        data-cursor-label={isFront ? cursorViewLabel(locale) : undefined}
        className="block w-full h-full group"
      >
        <div
          data-card-frame=""
          className="absolute inset-0 rounded-xs md:rounded-md overflow-hidden bg-cover isolate transform-gpu"
          style={{ backgroundImage: lqip ? `url(${lqip})` : undefined, backgroundPosition: position }}
        >
          {/* Far from the front: only the tiny blurred placeholder (no full-size request). */}
          {mountImage && base ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              data-card-img=""
              src={sanityImageLoader({ src: base, width: 1200, quality: 75 })}
              srcSet={srcSet}
              sizes={`${need}px`}
              alt={alt || label}
              draggable={false}
              decoding="async"
              fetchPriority={eager ? 'high' : 'auto'}
              loading={eager ? 'eager' : 'lazy'}
              className="absolute inset-0 w-full h-full object-cover select-none"
              style={{ objectPosition: position }}
            />
          ) : null}
        </div>

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-black/20 rounded-xs md:rounded-md transition-opacity duration-500 group-hover:opacity-70" />

        {/* Description legibility scrim (desktop only) */}
        {description && (
          <div
            className="hidden md:block absolute inset-y-0 left-0 w-3/5 bg-linear-to-r from-black/70 to-transparent rounded-l-xs md:rounded-l-md pointer-events-none"
            style={{
              opacity: showTitle ? 1 : 0,
              transition: showTitle ? `opacity 0.5s ease-out ${descStart}s` : 'opacity 0.15s ease',
            }}
          />
        )}

        {/* Description — front card reveals it line by line */}
        {description && (
          <div
            ref={descWrapRef}
            className="absolute left-0 right-0 px-0 min-[400px]:px-5 lg:px-0 lg:left-10 lg:right-auto lg:top-auto lg:bottom-[20%] lg:max-w-[45%] 2xl:max-w-[35%] lg:mt-0 lg:mb-0"
            style={{ top: mobileDescriptionTop != null ? `${mobileDescriptionTop}px` : undefined }}
          >
            <div className="relative pl-3">
              {/* Left accent bar — draws top→bottom in sync with the line reveal */}
              <span
                ref={barRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-[2px] bg-foreground/40 origin-top"
              />
              <p
                ref={pRef}
                className="font-sans text-foreground/75 text-[13px] leading-snug lg:text-sm lg:leading-relaxed"
                style={
                  reduced
                    ? {
                        opacity: showTitle ? 1 : 0,
                        transition: showTitle ? `opacity 0.5s ease-out ${descStart}s` : 'opacity 0.15s ease',
                      }
                    : undefined
                }
              >
                {description}
              </p>
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="absolute inset-0 p-5 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="font-mono text-xs md:text-sm text-foreground">
              {String(index).padStart(2, '0')}
            </span>
            <span className="font-mono text-xs md:text-sm text-foreground">
              {count} {count === 1 ? t.homePhotoOne : t.homePhotoOther}
            </span>
          </div>
          <div className="flex justify-between items-end gap-4">
            <span className="font-mono text-xs md:text-sm text-foreground shrink-0">
              {year}
            </span>
            <div className="flex flex-col items-end min-w-0">
            {kicker ? (
              <span
                className="font-mono text-[11px] md:text-sm text-foreground/80 lowercase translate-y-4 mb-1"
                style={{ opacity: showTitle ? 1 : 0, transition: showTitle ? 'opacity 0.5s ease-out 0.1s' : 'opacity 0.15s ease' }}
              >
                {kicker}
              </span>
            ) : null}
            <h2 className="font-serif text-[22px] md:text-4xl lg:text-5xl text-foreground font-bold text-right flex flex-wrap justify-end gap-x-[0.3em] translate-y-4">
              {label.split(' ').map((word, wi) => (
                <span key={wi} className="overflow-hidden pb-2 md:pb-6 inline-flex">
                  <span
                    style={{
                      display: 'inline-block',
                      opacity: showTitle ? 1 : 0,
                      transform: showTitle ? 'translateY(0)' : 'translateY(200%)',
                      transition: showTitle
                        ? `transform 0.5s ease-out ${0.1 + wi * 0.1}s`
                        : 'transform 0.15s ease',
                    }}
                  >
                    {word}
                  </span>
                </span>
              ))}
            </h2>
            </div>
          </div>
        </div>
      </a>
    </div>
  )
})

export default CarouselCard
