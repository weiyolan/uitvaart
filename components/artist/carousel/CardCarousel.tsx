"use client";
import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext, useRouter } from "../context/ArtistApp";
import type { ArtistImage } from "../SanityImage";
import CarouselCard from "./CarouselCard";
import ScrollHint from "./ScrollHint";
import CarouselRail, { M as STRIP_M, MOBILE_CARD_UP_SHIFT_VH } from "./CarouselRail";
import AsciiMarkers from "./AsciiMarkers";

/** One project card (localized). */
export type CarouselItem = {
  slug: string;
  label: string;
  kicker: string;
  description: string;
  image: ArtistImage;
  alt: string;
  count: number;
  year: string;
  href: string;
  bgColor: string;
};

const Z_DISTANCE = 150 //150
const LERP_FACTOR = 0.07
const PERSPECTIVE = 1200
const WHEEL_BREAKPOINT = 1024
// Card vertical stagger scales with card height (less on small phones, more on big screens)
const STAGGER_FRACTION = 0.09
const STAGGER_MIN = 12
const STAGGER_MAX = 120
// Fewer real cards than this → repeat them so the wrap-around loop has depth (2 → 6 …).
const MIN_LOOP = 6
// Cards behind the front that stay visible; deeper cards fade to 0 (was: fade over half the loop).
const BACK_VISIBLE = 6
// Cards within this ring distance of the front mount their full image; the rest show the lqip only.
const IMAGE_WINDOW = 3
// Rail jumps farther than this teleport to one card before the target, then animate one step.
const FAR_JUMP = 3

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

/** Opacity of a card at wrapped depth z (z > 0 = in front of the focal card). Shared by the ticker + the intro. */
function cardOpacity(wrappedZ: number, halfTotal: number) {
  if (wrappedZ > 0) {
    const frontDepth = Math.min(wrappedZ / Z_DISTANCE, 1)
    return Math.max(0, 1 - easeOutQuint(frontDepth))
  }
  const span = Math.min(halfTotal, BACK_VISIBLE * Z_DISTANCE)
  const back = Math.abs(wrappedZ) / span
  // Short loops (span = halfTotal): the old look. Long loops: also fade the last card to 0 before the cut-off.
  const tail = span < halfTotal ? Math.min(1, Math.max(0, (1 - back) / 0.15)) : 1
  return Math.max(0, 1 - Math.min(back, 1) * 0.8) * tail
}

/** Shortest distance between two indices on a ring of n. */
function ringDist(a: number, b: number, n: number) {
  const d = Math.abs(a - b) % n
  return Math.min(d, n - d)
}

/** Index of ?p=<slug> (back link from a project page), else 0. */
function initialIndex(items: CarouselItem[], p: string | null) {
  const i = p ? items.findIndex((it) => it.slug === p) : -1
  return i > 0 ? i : 0
}

export default function CardCarousel({ items }: { items: CarouselItem[] }) {
  const { width, height, t } = useAppContext()
  const router = useRouter()
  const TOTAL_REAL = items.length
  // ?p= seeds the first render (no flash of card 1). useSearchParams, not window.location: on a
  // client-side navigation the address bar is not updated yet when this first renders.
  const searchParams = useSearchParams()
  const [startIndex] = useState(() => initialIndex(items, searchParams.get('p')))
  const [activeIndex, setActiveIndex] = useState(startIndex)
  const [frontCardIndex, setFrontCardIndex] = useState(startIndex)
  const [scrollHintVisible, setScrollHintVisible] = useState(true)
  const [titleVisible, setTitleVisible] = useState(true)

  const bgColor = useMemo(() => darkenColor(items[activeIndex]?.bgColor || '#1a1a1a'), [activeIndex, items])

  const wrapperRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const scrollValue = useRef(startIndex * Z_DISTANCE)
  const currentValue = useRef(startIndex * Z_DISTANCE)
  const hasScrolled = useRef(false)
  const cardIndex = useRef(startIndex)
  const isAnimating = useRef(false)
  const timeouts = useRef<number[]>([])

  const isMobileWheel = !!width && width < WHEEL_BREAKPOINT

  // Strip ?p= once used, so a reload starts fresh and the URL stays canonical
  // (native replaceState is synced with the App Router).
  const hasP = searchParams.has('p')
  useEffect(() => {
    if (hasP) window.history.replaceState(null, '', window.location.pathname)
  }, [hasP])

  // Cards whose full image was mounted once stay mounted (no re-download / flicker when scrolling back).
  // Updated during render when the front card changes (React's "adjust state on prop change" pattern).
  const [seen, setSeen] = useState<{ front: number; set: Set<number> }>(() => ({ front: -1, set: new Set() }))

  // Repeat the cards only when there are too few for the infinite loop.
  const duplicated = useMemo(() => {
    if (!items.length || items.length >= MIN_LOOP) return items
    return Array.from({ length: Math.ceil(MIN_LOOP / items.length) }, () => items).flat()
  }, [items])
  const totalCards = duplicated.length
  const totalZDistance = totalCards * Z_DISTANCE
  if (seen.front !== frontCardIndex) {
    const set = new Set(seen.set)
    for (let i = 0; i < totalCards; i++) if (ringDist(i, frontCardIndex, totalCards) <= IMAGE_WINDOW) set.add(i)
    setSeen({ front: frontCardIndex, set })
  }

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

  // Left edge of the centered card — keep the project rail beside it on big screens
  const cardLeft = width ? Math.max(0, (width - cardWidth) / 2) : 0

  // Mobile only: shift the card + strip up by cardUpShiftPx (px) to open room for the description below the strip.
  const cardUpShiftPx = isMobileWheel && height ? Math.round((height * MOBILE_CARD_UP_SHIFT_VH) / 100) : 0
  // Description sits below the strip. In the card's local coords this is shift-independent (the card box carries the
  // shift): cardHeight (card bottom) + GAP_BELOW (to strip top) + VIEW_H (strip) + GAP_BELOW (to description).
  // Gap below the strip scales up a touch on larger phones (≤400 → 1.2, >400 → 1.6).
  // Only live for 400<width<768, since mobileDescriptionTop is null on desktop.
  const gapMul = (width ?? 0) > 400 ? 1.6 : 1.2
  const mobileDescriptionTop = isMobileWheel ? cardHeight + 2 * STRIP_M.GAP_BELOW * gapMul + STRIP_M.VIEW_H : null

  // Rail labels = project titles (desktop: ellipsis in the gutter + " | 01" index on wide screens).
  const railLabels = useMemo(() => items.map((it) => it.label), [items])
  // The " | 01" index only when the gutter also fits ~20 title characters (≈ 8.6px each at 14px Space Mono).
  const showRailIndex = (width ?? 0) > 1180 && cardLeft - 30 >= 25 * 8.6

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

  // Jump to a specific project index (shortest path). Far jumps teleport to one card before the
  // target first, so the lerp animates a single step instead of flying through every card.
  const goToIndex = useCallback((targetIndex: number) => {
    if (isAnimating.current) return
    const current = ((cardIndex.current % TOTAL_REAL) + TOTAL_REAL) % TOTAL_REAL
    let delta = targetIndex - current
    if (delta > TOTAL_REAL / 2) delta -= TOTAL_REAL
    else if (delta < -TOTAL_REAL / 2) delta += TOTAL_REAL
    if (Math.abs(delta) > FAR_JUMP) {
      const step = Math.sign(delta)
      cardIndex.current += delta - step
      scrollValue.current = currentValue.current = cardIndex.current * Z_DISTANCE
      delta = step
    }
    scrollBy(delta)
  }, [scrollBy, TOTAL_REAL])

  // Keyboard: arrows / PageUp / PageDown step, Enter opens the front card (unless a control has focus).
  const frontHref = items[activeIndex]?.href
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); scrollBy(1) }
      else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); scrollBy(-1) }
      else if (e.key === 'Enter' && frontHref && (!el || el === document.body || el === wrapperRef.current)) { e.preventDefault(); router.push(frontHref) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scrollBy, frontHref, router])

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
  const lastIdx = useRef({ active: startIndex, front: startIndex })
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

        // Opacity — asymmetric: cards in front fade fast, cards behind fade gently (BACK_VISIBLE deep)
        const opacity = cardOpacity(wrappedZ, halfTotal)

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
      // Exactly one duplicated card is the visual front, so the same-project duplicate at the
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
    const nav = q('nav'), heroTitle = q('hero-title'), rail = q('rail'), bottomBar = q('bottom-bar')

    gsap.set(wrapper, { autoAlpha: 1 })
    gsap.set(nav, { autoAlpha: 0, y: -20 })
    gsap.set(heroTitle, { autoAlpha: 0, y: -20 })
    gsap.set(rail, { autoAlpha: 0, x: -30 })
    gsap.set(bottomBar, { autoAlpha: 0, y: 20 })

    const cv = cardIndex.current * Z_DISTANCE
    const halfTotal = totalZDistance / 2

    // Build sorted list of visible cards with their target opacities
    const visibleCards: { el: HTMLDivElement; wrappedZ: number; opacity: number }[] = []
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      const rawZ = i * Z_DISTANCE - cv
      const wrappedZ = wrap(rawZ + halfTotal, totalZDistance) - halfTotal

      const opacity = cardOpacity(wrappedZ, halfTotal)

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
    tl.to(rail, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' }, 0)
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
          {duplicated.map((item, i) => {
            const near = ringDist(i, frontCardIndex, totalCards) <= IMAGE_WINDOW
            return (
            <CarouselCard
              key={`${item.slug}-${i}`}
              ref={(el) => { cardRefs.current[i] = el }}
              label={item.label}
              kicker={item.kicker}
              description={item.description}
              image={item.image}
              alt={item.alt}
              count={item.count}
              mountImage={near || seen.set.has(i)}
              eager={i === startIndex}
              year={item.year}
              index={(i % TOTAL_REAL) + 1}
              href={item.href}
              isFront={i === frontCardIndex}
              titleVisible={titleVisible}
              mobileDescriptionTop={mobileDescriptionTop}
            />
            )
          })}
        </div>
      </div>

      <CarouselRail
        labels={railLabels}
        showIndex={showRailIndex}
        activeIndex={activeIndex}
        onSelect={goToIndex}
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
