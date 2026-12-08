"use client";
import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext, useRouter } from "../context/ArtistApp"
import { flyToFullscreen } from "../lib/pageTransition";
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
// While a finger is down the stack follows it closely; after release the slower lerp is the momentum decay.
const DRAG_LERP = 0.25
// Finger travel (px) per card while dragging, and wheel delta (px) per card.
const DRAG_PX_PER_CARD = 110
const WHEEL_PX_PER_CARD = 120
// Flick momentum: release velocity (px/s) × this (s) = extra travel; capped at MAX_FLING cards.
const FLING_TIME = 0.3
const MAX_FLING = 8
// The wheel target may run at most this many cards ahead of the animation (no 30-card spins).
const MAX_AHEAD = 4
// Wheel idle time (ms) before snapping to the nearest card.
const WHEEL_SNAP_MS = 140
// A gesture that moved at least this fraction of a card always lands on the next card in that direction.
const SNAP_BIAS = 0.2
const PERSPECTIVE = 1200
const WHEEL_BREAKPOINT = 1024
// The stack recedes along a different diagonal per card ("scattered" depth): per card depth step, as a
// share of the card size (x, y), and a slight tilt (deg) that straightens out at the front.
const DRIFT_X = 0.11
const DRIFT_Y = 0.13
const DRIFT_X_MOBILE = 0.05
const DRIFT_Y_MOBILE = 0.09
const TILT_MAX = 1.8
const GOLDEN_ANGLE = 2.39996 // rad: consecutive cards head off in well-separated directions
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

/** Small seeded PRNG (mulberry32): the scatter is new on every visit, stable while on the page. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Unit drift direction + tilt per card. Biased upward (behind cards peek out above the front one). */
function makeDrift(n: number, seed: number) {
  const r = rng(seed)
  const start = r() * Math.PI * 2
  return Array.from({ length: n }, (_, i) => {
    const a = start + i * GOLDEN_ANGLE + (r() - 0.5) * 0.6
    const x = Math.cos(a)
    const y = Math.sin(a) * 0.75 - 0.45 // mostly up (-y), sometimes slightly down
    const len = Math.hypot(x, y) || 1
    return { x: x / len, y: y / len, tilt: (r() - 0.5) * 2 * TILT_MAX }
  })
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
  const { width, height, t, href } = useAppContext()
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
  // Card the last gesture settled on (snap origin) + live gesture state.
  const settled = useRef(startIndex)
  const dragging = useRef(false)
  const wheelTimer = useRef<number | undefined>(undefined)

  const isMobileWheel = !!width && width < WHEEL_BREAKPOINT

  // Strip ?p= once used, so a reload starts fresh and the URL stays canonical
  // (native replaceState is synced with the App Router).
  const hasP = searchParams.has('p')
  useEffect(() => {
    if (hasP) window.history.replaceState(null, '', window.location.pathname)
  }, [hasP])

  // Opening a project: first stamp ?p=<slug> on the current history entry, so the browser's back
  // button returns to this card (seeded via ?p= above, then stripped again) instead of card 1.
  // With the clicked card's picture: it grows to the full screen while the project page loads.
  const openProject = useCallback((item: CarouselItem, card?: HTMLElement | null) => {
    window.history.replaceState(null, '', `${window.location.pathname}?p=${encodeURIComponent(item.slug)}`)
    const img = card?.querySelector<HTMLImageElement>('img[data-card-img]')
    const box = card?.querySelector<HTMLElement>('[data-card-frame]')
    if (img && box) {
      flyToFullscreen({
        from: box.getBoundingClientRect(),
        src: img.complete && img.naturalWidth ? img.currentSrc || img.src : '',
        lqip: item.image.asset?.metadata?.lqip,
        position: img.style.objectPosition || 'center',
        radius: parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0,
      })
    }
    router.push(item.href)
  }, [router])

  // The front project's page is fetched ahead, so a click opens it right away.
  const frontHref = items[activeIndex]?.href
  useEffect(() => {
    if (frontHref) router.prefetch(href(frontHref))
  }, [frontHref, router, href])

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

  // Responsive card dimensions (16:9, centered) — as large as the room allows next to the rail.
  const cardWidth = useMemo(() => {
    if (!width || !height) return 800
    const maxW = width < 768 ? width * 0.9 : width * 0.84
    const maxH = height * (width < 768 ? 0.7 : 0.76)
    return Math.min(maxW, maxH * (16 / 9))
  }, [width, height])
  const cardHeight = cardWidth * (9 / 16)

  // Per-card drift (px per card of depth) + tilt.
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31))
  const xStep = cardWidth * (isMobileWheel ? DRIFT_X_MOBILE : DRIFT_X)
  const yStep = cardHeight * (isMobileWheel ? DRIFT_Y_MOBILE : DRIFT_Y)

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

  const markScrolled = useCallback(() => {
    if (!hasScrolled.current) {
      hasScrolled.current = true
      setScrollHintVisible(false)
    }
  }, [])

  // Snap the target to a whole card. Any move ≥ SNAP_BIAS of a card from the last settled card
  // lands at least one card further in that direction (short swipes / small wheel ticks still step).
  const snap = useCallback(() => {
    const pos = scrollValue.current / Z_DISTANCE
    const off = pos - settled.current
    const idx = Math.abs(off) >= SNAP_BIAS
      ? settled.current + Math.sign(off) * Math.max(1, Math.round(Math.abs(off)))
      : settled.current
    settled.current = idx
    scrollValue.current = idx * Z_DISTANCE
  }, [])

  // Step a whole number of cards (keyboard, rail).
  const scrollBy = useCallback((delta: number) => {
    if (delta === 0) return
    markScrolled()
    settled.current += delta
    scrollValue.current = settled.current * Z_DISTANCE
  }, [markScrolled])

  // Clear a pending wheel snap on unmount.
  useEffect(() => () => window.clearTimeout(wheelTimer.current), [])

  // Jump to a specific project index (shortest path). Far jumps teleport to one card before the
  // target first, so the lerp animates a single step instead of flying through every card.
  const goToIndex = useCallback((targetIndex: number) => {
    const current = ((settled.current % TOTAL_REAL) + TOTAL_REAL) % TOTAL_REAL
    let delta = targetIndex - current
    if (delta > TOTAL_REAL / 2) delta -= TOTAL_REAL
    else if (delta < -TOTAL_REAL / 2) delta += TOTAL_REAL
    if (Math.abs(delta) > FAR_JUMP) {
      const step = Math.sign(delta)
      settled.current += delta - step
      scrollValue.current = currentValue.current = settled.current * Z_DISTANCE
      delta = step
    }
    scrollBy(delta)
  }, [scrollBy, TOTAL_REAL])

  // Keyboard: arrows / PageUp / PageDown step, Enter opens the front card (unless a control has focus).
  const frontItem = items[activeIndex]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); scrollBy(1) }
      else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); scrollBy(-1) }
      else if (e.key === 'Enter' && frontItem && (!el || el === document.body || el === wrapperRef.current)) { e.preventDefault(); openProject(frontItem, cardRefs.current[lastIdx.current.front]) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scrollBy, frontItem, openProject])

  // Wheel + touch drive the target continuously (the stack follows the gesture), then snap to a card.
  useGSAP(() => {
    const wheelObs = Observer.create({
      target: window,
      type: 'wheel',
      preventDefault: true,
      onWheel: (self) => {
        markScrolled()
        const dz = (self.deltaY / WHEEL_PX_PER_CARD) * Z_DISTANCE
        const max = MAX_AHEAD * Z_DISTANCE
        scrollValue.current = gsap.utils.clamp(currentValue.current - max, currentValue.current + max, scrollValue.current + dz)
        window.clearTimeout(wheelTimer.current)
        wheelTimer.current = window.setTimeout(snap, WHEEL_SNAP_MS)
      },
    })
    const touchObs = Observer.create({
      target: window,
      type: 'touch',
      preventDefault: true,
      lockAxis: true, // follow the gesture's dominant axis only
      dragMinimum: 4, // taps stay clicks
      onDragStart: () => {
        markScrolled()
        dragging.current = true
        // Grab: stop any momentum where the stack is now, and measure the snap from the nearest card.
        scrollValue.current = currentValue.current
        settled.current = Math.round(currentValue.current / Z_DISTANCE)
      },
      // Finger up / left → next card (deltas are negative), down / right → previous.
      onDrag: (self) => {
        const d = self.axis === 'x' ? self.deltaX : self.deltaY
        scrollValue.current -= (d / DRAG_PX_PER_CARD) * Z_DISTANCE
      },
      onDragEnd: (self) => {
        dragging.current = false
        const v = self.axis === 'x' ? self.velocityX : self.velocityY
        const fling = gsap.utils.clamp(-MAX_FLING, MAX_FLING, (-v * FLING_TIME) / DRAG_PX_PER_CARD)
        scrollValue.current += fling * Z_DISTANCE
        snap()
      },
    })
    return () => {
      wheelObs.kill()
      touchObs.kill()
    }
  }, { dependencies: [snap, markScrolled] })

  // GSAP ticker render loop
  const lastIdx = useRef({ active: startIndex, front: startIndex, resting: true })
  const drift = useMemo(() => makeDrift(totalCards, seed), [totalCards, seed])
  useGSAP(() => {
    // Last written style per card: only touch the DOM when a value changes (no work while at rest).
    const last = cardRefs.current.map(() => ({ t: '', z: -1, o: -1, p: '' }))
    let rendered = NaN
    function onTick() {
      // Lerp toward target
      const delta = scrollValue.current - currentValue.current
      currentValue.current += delta * (dragging.current ? DRAG_LERP : LERP_FACTOR)
      if (Math.abs(delta) < 0.01) currentValue.current = scrollValue.current

      // Title/description only once the stack has come to rest.
      const resting = !dragging.current && Math.abs(delta) < Z_DISTANCE * 0.02
      if (resting !== lastIdx.current.resting) {
        lastIdx.current.resting = resting
        setTitleVisible(resting)
      }
      if (currentValue.current === rendered) return
      rendered = currentValue.current

      const halfTotal = totalZDistance / 2

      cardRefs.current.forEach((el, i) => {
        if (!el) return
        const prev = last[i] ?? (last[i] = { t: '', z: -1, o: -1, p: '' })

        // Wrapped z-position
        const rawZ = i * Z_DISTANCE - currentValue.current
        const wrappedZ = wrap(rawZ + halfTotal, totalZDistance) - halfTotal

        // Perspective scale — cards further back appear smaller
        const perspectiveScale = PERSPECTIVE / (PERSPECTIVE - wrappedZ)

        // Each card travels its own straight diagonal: in from the back on one side, out past the
        // viewer on the other. Offsets shrink with depth (perspective), the tilt fades out at the front.
        const cardDepth = wrappedZ / Z_DISTANCE
        const d = drift[i]
        const x = -cardDepth * xStep * d.x * perspectiveScale
        const y = -cardDepth * yStep * d.y * perspectiveScale
        const tilt = Math.max(-1, Math.min(1, -cardDepth)) * d.tilt

        // Opacity — asymmetric: cards in front fade fast, cards behind fade gently (BACK_VISIBLE deep)
        const opacity = Math.round(cardOpacity(wrappedZ, halfTotal) * 1000) / 1000

        // z-index — front cards on top
        const zIndex = totalCards - Math.abs(Math.round(wrappedZ / Z_DISTANCE))
        const transform = opacity < 0.01 ? prev.t : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${perspectiveScale.toFixed(4)})`
        const pe = wrappedZ < Z_DISTANCE * 0.1 && wrappedZ > -Z_DISTANCE * 0.5 ? 'auto' : 'none'
        if (transform !== prev.t) el.style.transform = prev.t = transform
        if (zIndex !== prev.z) el.style.zIndex = String((prev.z = zIndex))
        if (opacity !== prev.o) {
          el.style.opacity = String(opacity)
          el.style.visibility = opacity < 0.01 ? 'hidden' : 'visible'
          prev.o = opacity
        }
        if (pe !== prev.p) el.style.pointerEvents = prev.p = pe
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
  }, { dependencies: [totalCards, totalZDistance, TOTAL_REAL, xStep, yStep, drift] })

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

    const cv = settled.current * Z_DISTANCE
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
              onOpen={() => openProject(item, cardRefs.current[i])}
              cardWidth={cardWidth}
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
