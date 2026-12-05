"use client";
import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";
import type { ArtistImage } from "../SanityImage";
import CarouselCard from "./CarouselCard";
import ScrollHint from "./ScrollHint";
import CategoryList, { M as STRIP_M, MOBILE_CARD_UP_SHIFT_VH } from "./CategoryList";
import AsciiMarkers from "./AsciiMarkers";

/** What the carousel needs per card (old getStaticProps shape + localized label/description). */
export type CarouselCategory = {
  slug: string;
  label: string;
  description: string;
  image: ArtistImage;
  alt: string;
  projectCount: number;
  year: string;
  href: string;
  bgColor: string;
  customBgColor: boolean;
};

const Z_DISTANCE = 150 //150
const LERP_FACTOR = 0.07
const PERSPECTIVE = 1200
const WHEEL_BREAKPOINT = 1024
// Card vertical stagger scales with card height (less on small phones, more on big screens)
const STAGGER_FRACTION = 0.09
const STAGGER_MIN = 12
const STAGGER_MAX = 120
// Category-rail label fit (desktop): show full labels only when the left gutter can hold the longest one
const RAIL_GAP = 24 // keep in sync with CategoryList's RAIL_GAP
const DESKTOP_LABEL_CHAR_PX = 8.6 // ≈ Space Mono advance width at md:text-sm (14px)

function easeOutQuint(t: number) {
  return 1-Math.pow(1-t,5)
}

function darkenColor(hex: string, lightness = 12, satBoost = 10) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s: number
  const d = max - min
  if (d === 0) { h = 0; s = 0 }
  else {
    s = d / (1 - Math.abs(max + min - 1))
    switch (max) {
      case r: h = ((g - b) / d + 6) % 6 * 60; break
      case g: h = ((b - r) / d + 2) * 60; break
      case b: h = ((r - g) / d + 4) * 60; break
    }
  }
  s = Math.min(s * satBoost, 1)
  const l = lightness / 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs((h / 60) % 2 - 1))
  const m = l - c / 2
  let r1, g1, b1
  if (h < 60) { r1 = c; g1 = x; b1 = 0 }
  else if (h < 120) { r1 = x; g1 = c; b1 = 0 }
  else if (h < 180) { r1 = 0; g1 = c; b1 = x }
  else if (h < 240) { r1 = 0; g1 = x; b1 = c }
  else if (h < 300) { r1 = x; g1 = 0; b1 = c }
  else { r1 = c; g1 = 0; b1 = x }
  return `rgb(${Math.round((r1 + m) * 255)}, ${Math.round((g1 + m) * 255)}, ${Math.round((b1 + m) * 255)})`
}

function wrap(value: number, total: number) {
  return ((value % total) + total) % total
}

export default function CardCarousel({ categories }: { categories: CarouselCategory[] }) {
  const { width, height, categoryShortLabels, t } = useAppContext()
  const TOTAL_REAL = categories.length
  const [activeIndex, setActiveIndex] = useState(0)
  const [frontCardIndex, setFrontCardIndex] = useState(0)
  const [scrollHintVisible, setScrollHintVisible] = useState(true)
  const [titleVisible, setTitleVisible] = useState(true)

  const bgColor = useMemo(() => {
    const cat = categories[activeIndex]
    const color = cat?.bgColor || '#1a1a1a'
    if (cat?.customBgColor) return color
    return darkenColor(color)
  }, [activeIndex, categories])

  const wrapperRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const scrollValue = useRef(0)
  const currentValue = useRef(0)
  const hasScrolled = useRef(false)
  const cardIndex = useRef(0)
  const isAnimating = useRef(false)
  const timeouts = useRef<number[]>([])

  const isMobileWheel = !!width && width < WHEEL_BREAKPOINT

  // Duplicate categories for infinite loop
  const duplicated = useMemo(() => [...categories, ...categories], [categories])
  const totalCards = duplicated.length
  const totalZDistance = totalCards * Z_DISTANCE

  // Responsive card dimensions (16:9, centered)
  const cardWidth = useMemo(() => {
    if (!width || !height) return 800
    const maxW = width < 768 ? width * 0.9 : width * 0.75
    const maxH = height * 0.7
    return Math.min(maxW, maxH * (16 / 9))
  }, [width, height])
  const cardHeight = cardWidth * (9 / 16)

  // Vertical stagger between stacked cards, proportional to card size
  const yStep = Math.max(STAGGER_MIN, Math.min(STAGGER_MAX, cardHeight * STAGGER_FRACTION))

  // Left edge of the centered card — keep the category rail beside it on big screens
  const cardLeft = width ? Math.max(0, (width - cardWidth) / 2) : 0

  // Mobile only: shift the card + strip up by cardUpShiftPx (px) to open room for the description below the strip.
  const cardUpShiftPx = isMobileWheel && height ? Math.round((height * MOBILE_CARD_UP_SHIFT_VH) / 100) : 0
  // Description sits below the strip. In the card's local coords this is shift-independent (the card box carries the
  // shift): cardHeight (card bottom) + GAP_BELOW (to strip top) + VIEW_H (strip) + GAP_BELOW (to description).
  // Gap below the strip scales up a touch on larger phones (≤400 → 1.2, >400 → 1.6).
  // Only live for 400<width<768, since mobileDescriptionTop is null on desktop.
  const gapMul = (width ?? 0) > 400 ? 1.6 : 1.2
  const mobileDescriptionTop = isMobileWheel ? cardHeight + 2 * STRIP_M.GAP_BELOW * gapMul + STRIP_M.VIEW_H : null

  // Category labels: short on the mobile strip, and on desktop until the left gutter can fit the
  // longest full label — so full labels never clip (no fade needed). FR labels are longer, so the
  // threshold rises automatically with label length.
  const longestFullPx = useMemo(
    () => categories.reduce((m, c) => Math.max(m, c.label?.length || 0), 0) * DESKTOP_LABEL_CHAR_PX,
    [categories]
  )
  const useShortLabels = isMobileWheel || cardLeft - RAIL_GAP < longestFullPx
  const wheelLabels = useMemo(
    () => categories.map((c, i) => {
      const base = useShortLabels ? (categoryShortLabels?.[c.slug] || c.label) : c.label
      // Append (after the name, since the rail is right-aligned) a zero-padded index ("01.", "02.") + an extra (en-space) gap;   doesn't collapse like ASCII spaces
      return (width ?? 0) > 1180 ? `${base} | ${String(i + 1).padStart(2, '0')}` : base //\u2002
    }),
    [categories, useShortLabels, categoryShortLabels, width]
  )

  // Shared scroll-by-delta logic
  const scrollBy = useCallback((delta: number) => {
    if (delta === 0) return
    if (isAnimating.current) return
    isAnimating.current = true

    cardIndex.current += delta
    scrollValue.current = cardIndex.current * Z_DISTANCE

    setTitleVisible(false)

    if (!hasScrolled.current) {
      hasScrolled.current = true
      setScrollHintVisible(false)
    }

    timeouts.current.push(window.setTimeout(() => {
      isAnimating.current = false
      setTitleVisible(true)
    }, 800))
  }, [])

  // Clear pending timeouts on unmount (also between StrictMode's double effect run)
  useEffect(() => {
    const pending = timeouts.current
    return () => {
      pending.forEach((id) => clearTimeout(id))
      pending.length = 0
      isAnimating.current = false
    }
  }, [])

  // Jump to a specific category index (shortest path)
  const goToIndex = useCallback((targetIndex: number) => {
    const current = ((cardIndex.current % TOTAL_REAL) + TOTAL_REAL) % TOTAL_REAL
    let delta = targetIndex - current
    if (delta > TOTAL_REAL / 2) delta -= TOTAL_REAL
    else if (delta < -TOTAL_REAL / 2) delta += TOTAL_REAL
    scrollBy(delta)
  }, [scrollBy, TOTAL_REAL])

  // Wheel/touch input via separate Observers — touch direction is inverted
  useGSAP(() => {
    const wheelObs = Observer.create({
      target: window,
      type: 'wheel',
      preventDefault: true,
      onUp: () => scrollBy(-1),
      onDown: () => scrollBy(1),
      tolerance: 50,
    })
    const touchObs = Observer.create({
      target: window,
      type: 'touch',
      preventDefault: true,
      lockAxis: true, // lock to the gesture's dominant axis so a diagonal swipe fires once
      onUp: () => scrollBy(1),
      onDown: () => scrollBy(-1),
      onLeft: () => scrollBy(1),
      onRight: () => scrollBy(-1),
      tolerance: 50,
    })
    return () => {
      wheelObs.kill()
      touchObs.kill()
    }
  }, { dependencies: [scrollBy] })

  // GSAP ticker render loop
  const lastIdx = useRef({ active: 0, front: 0 })
  useGSAP(() => {
    function onTick() {
      // Lerp toward target
      const delta = scrollValue.current - currentValue.current
      currentValue.current += delta * LERP_FACTOR

      const halfTotal = totalZDistance / 2

      cardRefs.current.forEach((el, i) => {
        if (!el) return

        // Wrapped z-position
        const rawZ = i * Z_DISTANCE - currentValue.current
        const wrappedZ = wrap(rawZ + halfTotal, totalZDistance) - halfTotal

        // Perspective scale — cards further back appear smaller
        const perspectiveScale = PERSPECTIVE / (PERSPECTIVE - wrappedZ)

        // Y offset — derived from perspective scale so gaps diminish with depth
        const cardDepth = wrappedZ / Z_DISTANCE
        const yOffset = cardDepth * yStep * perspectiveScale

        // Opacity — asymmetric: cards in front fade fast, cards behind fade gently
        let opacity
        if (wrappedZ > 0) {
          const frontDepth = Math.min(wrappedZ / Z_DISTANCE, 1)
          opacity = Math.max(0, 1 - easeOutQuint(frontDepth))
        } else {
          const backDepth = Math.abs(wrappedZ) / halfTotal
          opacity = Math.max(0, 1 - backDepth * 0.8)
        }

        // z-index — front cards on top
        const zIndex = totalCards - Math.abs(Math.round(wrappedZ / Z_DISTANCE))
        el.style.transform = `translateY(${yOffset}px) scale(${perspectiveScale})`
        el.style.zIndex = String(zIndex)

        el.style.opacity = String(opacity)
        el.style.visibility = opacity < 0.01 ? 'hidden' : 'visible'
        el.style.pointerEvents = wrappedZ < Z_DISTANCE * 0.1 && wrappedZ > -Z_DISTANCE * 0.5 ? 'auto' : 'none'
      })

      // Determine active (front) card index
      const rawIndex = Math.round(currentValue.current / Z_DISTANCE)
      const normalized = ((rawIndex % TOTAL_REAL) + TOTAL_REAL) % TOTAL_REAL
      // Only touch React state when the index actually changes
      if (lastIdx.current.active !== normalized) {
        lastIdx.current.active = normalized
        setActiveIndex(normalized)
      }
      // Exactly one duplicated card is the visual front, so the same-category duplicate at the
      // back of the loop never renders a faint duplicate title/description.
      const front = ((rawIndex % totalCards) + totalCards) % totalCards
      if (lastIdx.current.front !== front) {
        lastIdx.current.front = front
        setFrontCardIndex(front)
      }
    }

    gsap.ticker.add(onTick)
    return () => gsap.ticker.remove(onTick)
  }, { dependencies: [totalCards, totalZDistance, TOTAL_REAL, yStep] })

  // Initial reveal: show wrapper, hide the chrome, then stagger cards in by depth while the chrome comes alive.
  // Selectors are scoped to the .artist root (the nav lives in the shell, outside this component).
  useGSAP(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const root: ParentNode = wrapper.closest('.artist') ?? document
    const q = (name: string) => Array.from(root.querySelectorAll(`[data-transition="${name}"]`))
    const nav = q('nav'), heroTitle = q('hero-title'), categoryList = q('category-list'), bottomBar = q('bottom-bar')

    gsap.set(wrapper, { autoAlpha: 1 })
    gsap.set(nav, { autoAlpha: 0, y: -20 })
    gsap.set(heroTitle, { autoAlpha: 0, y: -20 })
    gsap.set(categoryList, { autoAlpha: 0, x: -30 })
    gsap.set(bottomBar, { autoAlpha: 0, y: 20 })

    const cv = cardIndex.current * Z_DISTANCE
    const halfTotal = totalZDistance / 2

    // Build sorted list of visible cards with their target opacities
    const visibleCards: { el: HTMLDivElement; wrappedZ: number; opacity: number }[] = []
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      const rawZ = i * Z_DISTANCE - cv
      const wrappedZ = wrap(rawZ + halfTotal, totalZDistance) - halfTotal

      let opacity
      if (wrappedZ > 0) {
        const frontDepth = Math.min(wrappedZ / Z_DISTANCE, 1)
        opacity = Math.max(0, 1 - easeOutQuint(frontDepth))
      } else {
        const backDepth = Math.abs(wrappedZ) / halfTotal
        opacity = Math.max(0, 1 - backDepth * 0.8)
      }

      if (opacity >= 0.01) {
        visibleCards.push({ el, wrappedZ, opacity })
      }
    })

    // Sort: front card first (wrappedZ closest to 0), then by depth behind
    visibleCards.sort((a, b) => a.wrappedZ - b.wrappedZ)
    visibleCards.reverse()

    const tl = gsap.timeline()

    // Stagger cards in by depth
    visibleCards.forEach((card, idx) => {
      tl.to(card.el, {
        autoAlpha: card.opacity,
        duration: 0.3,
        ease: 'power2.out',
      }, idx * 0.08)
    })

    // UI chrome comes alive alongside the stagger
    tl.to(nav, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0)
    tl.to(heroTitle, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0)
    tl.to(categoryList, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' }, 0)
    tl.to(bottomBar, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0)

    return () => { tl.kill() }
  }, { dependencies: [totalZDistance] })

  return (
    <div
      ref={wrapperRef}
      data-transition="carousel-wrapper"
      className="fixed inset-0 flex items-center justify-center invisible"
      style={{ backgroundColor: bgColor, transition: 'background-color 0.8s ease' }}
    >
      {/* Card container */}
      <div
        className="relative"
        style={{
          width: cardWidth,
          height: cardHeight,
          transform: cardUpShiftPx ? `translateY(-${cardUpShiftPx}px)` : undefined,
        }}
      >
        {/* Card stack */}
        <div className="relative w-full h-full">
          {duplicated.map((cat, i) => (
            <CarouselCard
              key={`${cat.slug}-${i}`}
              ref={(el) => { cardRefs.current[i] = el }}
              label={cat.label}
              description={cat.description}
              image={cat.image}
              alt={cat.alt}
              projectCount={cat.projectCount}
              year={cat.year}
              index={(i % TOTAL_REAL) + 1}
              href={cat.href}
              isFront={i === frontCardIndex}
              titleVisible={titleVisible}
              mobileDescriptionTop={mobileDescriptionTop}
            />
          ))}
        </div>
      </div>

      <CategoryList
        categories={wheelLabels}
        activeIndex={activeIndex}
        onCategoryClick={goToIndex}
        scrollRef={currentValue}
        zDistance={Z_DISTANCE}
        isMobile={isMobileWheel}
        cardLeft={cardLeft}
        cardHeight={cardHeight}
        cardUpShiftPx={cardUpShiftPx}
      />
    <div data-transition="bottom-bar" className="fixed bottom-0 left-0 right-0 z-40 flex justify-between items-center pl-1 pr-6 sm:px-6 md:px-10 pb-5 md:pb-7 pointer-events-none">
        <AsciiMarkers activeIndex={activeIndex} total={TOTAL_REAL} visible={1} />
      <span className="font-mono text-xs md:text-sm text-foreground/60 whitespace-nowrap">
        <span className="hidden sm:inline">{t.homeLocation}</span>
        <span className="sm:hidden">{t.homeLocationShort}</span>
        </span>
    </div>
      <ScrollHint visible={scrollHintVisible} />
    </div>
  )
}
