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
import ProjectScale from "./ProjectScale";
import HomeContact, { type PortraitImage } from "./HomeContact";
import FlowBackground, { FlowOverlay } from "./flow/FlowBackground";
import FlowTuner from "./flow/FlowTuner";
import PhotoTrail, { type TrailPhoto } from "./PhotoTrail";
import { useFlowSettings } from "./flow/settings";
import { buildLanes, place, exitOpacity } from "./flow/path";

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
  /** Miniatures that flip under the cursor on the front card (./PhotoTrail). */
  trail: TrailPhoto[];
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
const WHEEL_BREAKPOINT = 1024
// Fewer real cards than this → repeat them so the wrap-around loop has depth (2 → 6 …).
const MIN_LOOP = 6
// Cards behind the front that stay visible; deeper cards fade to 0 (was: fade over half the loop).
const BACK_VISIBLE = 6
// Cards within this ring distance of the front mount their full image; the rest show the lqip only.
const IMAGE_WINDOW = 3
// Rail jumps farther than this teleport to one card before the target, then animate one step.
const FAR_JUMP = 3

/** Card position (in cards) → drawn position: the stack slows down around each whole card and speeds up
    between two, so each card lingers in focus while the stack moves. A sine ease, so it never stops dead
    (no tick): speed is (1 − a) of normal on a card and (1 + a) halfway between. a = 0 → linear. */
function dwell(pos: number, a: number) {
  if (a <= 0) return pos
  return pos - (a * Math.sin(2 * Math.PI * pos)) / (2 * Math.PI)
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
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)] as [number, number, number]
}

function wrap(value: number, total: number) {
  return ((value % total) + total) % total
}

/** Opacity of a card at depth `passedZ` (> 0 = already passed, on its way out; < 0 = waiting behind the
    focal card). Note wrappedZ itself is > 0 for the NEXT cards, so callers pass -wrappedZ. Shared by the ticker + the intro. */
function cardOpacity(passedZ: number, halfTotal: number, exitU = 0, fadeAt = 0) {
  if (passedZ > 0) return exitOpacity(exitU, fadeAt)
  const span = Math.min(halfTotal, BACK_VISIBLE * Z_DISTANCE)
  const back = Math.abs(passedZ) / span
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

export default function CardCarousel({ items, portrait = null }: { items: CarouselItem[]; portrait?: PortraitImage | null }) {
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

  const { values: flow } = useFlowSettings()

  const wrapperRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const scrollValue = useRef(startIndex * Z_DISTANCE)
  const currentValue = useRef(startIndex * Z_DISTANCE)
  // What is drawn: currentValue through the dwell curve (cards + background follow this one).
  const shownValue = useRef(startIndex * Z_DISTANCE)
  const dwellAmt = useRef(0)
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
    const maxH = height * (width < 768 ? 0.7 : flow.cardSize)
    return Math.min(maxW, maxH * (16 / 9))
  }, [width, height, flow.cardSize])
  const cardHeight = cardWidth * (9 / 16)

  // The two lanes of the double flow (even cards → lane A, odd → lane B), px around the card box centre.
  const narrow = !!width && !!height && width < 768 && height > width
  const lanes = useMemo(() => buildLanes(width || 1280, height || 800, flow.bend, narrow), [width, height, flow.bend, narrow])
  // Background: darkened palette colour + lqip per (duplicated) card.
  const bgColors = useMemo(() => duplicated.map((it) => darkenColor(it.bgColor || '#1a1a1a')), [duplicated])
  const lqips = useMemo(() => duplicated.map((it) => it.image.asset?.metadata?.lqip), [duplicated])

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
  useGSAP(() => {
    // Last written style per card: only touch the DOM when a value changes (no work while at rest).
    const last = cardRefs.current.map(() => ({ t: '', z: -1, o: -1, p: '' }))
    let rendered = NaN
    function onTick(_time: number, deltaMs: number) {
      // Lerp toward target, per 60 Hz frame: the same feel at 30 / 60 / 120 fps (Safari often runs at 60
      // or 30 in Low Power mode where Chrome runs at 120 on ProMotion screens).
      const frames = Math.min(Math.max(deltaMs, 1), 100) / (1000 / 60)
      const k = 1 - Math.pow(1 - (dragging.current ? DRAG_LERP : LERP_FACTOR), frames)
      const delta = scrollValue.current - currentValue.current
      currentValue.current += delta * k
      if (Math.abs(delta) < 0.01) currentValue.current = scrollValue.current

      // Dwell: the stack slows down around each whole card while it moves (cards linger in focus); eased
      // off while a finger drags (the card stays under the finger) and back on after release.
      dwellAmt.current += ((dragging.current ? 0 : flow.dwell) - dwellAmt.current) * Math.min(1, 0.15 * frames)
      if (Math.abs(dwellAmt.current - flow.dwell) < 0.001 && !dragging.current) dwellAmt.current = flow.dwell
      const shown = dwell(currentValue.current / Z_DISTANCE, dwellAmt.current) * Z_DISTANCE
      shownValue.current = shown

      // Title/description once the stack looks still (it creeps into focus slowly at the end of the lerp).
      const resting = !dragging.current && Math.abs(scrollValue.current - shown) < Z_DISTANCE * 0.02
      if (resting !== lastIdx.current.resting) {
        lastIdx.current.resting = resting
        setTitleVisible(resting)
      }
      if (shown === rendered) return
      rendered = shown

      const halfTotal = totalZDistance / 2

      cardRefs.current.forEach((el, i) => {
        if (!el) return
        const prev = last[i] ?? (last[i] = { t: '', z: -1, o: -1, p: '' })

        // Wrapped z-position
        const rawZ = i * Z_DISTANCE - shown
        const wrappedZ = wrap(rawZ + halfTotal, totalZDistance) - halfTotal

        // Double flow: waiting cards sit along their lane's incoming curve (smaller further back), the
        // focal card is centred and level, a passed card leaves along the outgoing curve, fading out
        // where flow.fadeAt says (0 = just after the centre … 1 = off screen).
        const s = -wrappedZ / Z_DISTANCE // cards past the focus: > 0 leaving, < 0 waiting (the next ones)
        const p = place(s, lanes[i % 2])
        const opacity = Math.round(cardOpacity(-wrappedZ, halfTotal, p.u, flow.fadeAt) * 1000) / 1000

        // z-index — a leaving card above everything, then the focal card, then the waiting ones by depth
        const zIndex = s > 0 ? totalCards + 1 : totalCards - Math.abs(Math.round(s))
        const transform = opacity < 0.01 ? prev.t : `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(4)}rad) scale(${p.scale.toFixed(4)})`
        const pe = s < 0.1 && s > -0.5 ? 'auto' : 'none'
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
  }, { dependencies: [totalCards, totalZDistance, TOTAL_REAL, lanes, flow.fadeAt, flow.dwell] })

  // Initial reveal: show wrapper, hide the chrome, then stagger cards in by depth while the chrome comes alive.
  // Selectors are scoped to the .artist root (the nav lives in the shell, outside this component).
  useGSAP(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const root: ParentNode = wrapper.closest('.artist') ?? document
    const q = (name: string) => Array.from(root.querySelectorAll(`[data-transition="${name}"]`))
    const nav = q('nav'), heroTitle = q('hero-title'), rail = q('rail'), bottomBar = [...q('bottom-bar'), ...q('contact-edge')]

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

      const opacity = cardOpacity(-wrappedZ, halfTotal, 1, flow.fadeAt) // passed cards: already gone

      if (opacity >= 0.01) {
        visibleCards.push({ el, wrappedZ, opacity })
      }
    })

    // Sort: front card first (wrappedZ closest to 0), then by depth behind
    visibleCards.sort((a, b) => Math.abs(a.wrappedZ) - Math.abs(b.wrappedZ))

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
    >
      <FlowBackground
        colors={bgColors}
        lqips={lqips}
        scrollRef={shownValue}
        zDistance={Z_DISTANCE}
        lanes={lanes}
        width={width || 0}
        height={height || 0}
        offsetY={cardUpShiftPx}
        glow={flow.glow}
        lines={flow.lines}
      />
      {/* Card container */}
      <div
        className="relative isolate"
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

      {flow.grain ? <FlowOverlay /> : null}
      <FlowTuner />
      <PhotoTrail photos={duplicated[frontCardIndex]?.trail ?? []} cardKey={String(frontCardIndex)} moving={!titleVisible} />

      <CarouselRail
        labels={railLabels}
        showIndex={showRailIndex}
        activeIndex={activeIndex}
        onSelect={goToIndex}
        scrollRef={shownValue}
        zDistance={Z_DISTANCE}
        isMobile={isMobileWheel}
        cardLeft={cardLeft}
        cardHeight={cardHeight}
        cardUpShiftPx={cardUpShiftPx}
      />
      <HomeContact portrait={portrait} />
      <div data-transition="bottom-bar" className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-5 sm:px-6 md:px-10 pb-5 md:pb-7">
        <div className="sm:hidden mb-4">
          <HomeContact compact />
        </div>
        <div className="flex justify-between items-end gap-6 sm:gap-10">
          <ProjectScale activeIndex={activeIndex} labels={railLabels} onSelect={goToIndex} />
          <span className="sm:hidden font-mono text-xs text-foreground/45 whitespace-nowrap">{t.homeLocationShort}</span>
        </div>
      </div>
      <ScrollHint visible={scrollHintVisible} />
    </div>
  )
}
