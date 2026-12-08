"use client";
/* Miniatures of the front project's photos, floating just under the cursor while it rests on the
   front card (same look as the project hero's prev / next peek). Every STEP px of pointer travel
   swaps to the next photo, so moving the mouse flips through the project. Fine pointers only, not
   with reduced motion. Hidden while the stack moves, on click (the card flies to its page), and
   when the pointer leaves the card. Portalled to .artist; the cursor (z 10000) stays above. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "../lib/gsap";
import sanityImageLoader from "@/lib/sanity-image-loader";

export type TrailPhoto = { src: string; ratio: number; position: string };

const BOX = 190; // px: the longer side of a miniature
const GAP = 52; // px from the pointer to the miniature's top edge (clears the 88 px "View" ring)
const STEP = 46; // px of pointer travel per swap

type TrailImage = { hotspot?: { x?: number | null; y?: number | null } | null; asset?: { url?: string | null; metadata?: { dimensions?: { aspectRatio?: number | null } | null } | null } | null };

export function trailPhotos(images: (TrailImage | null)[] | null | undefined): TrailPhoto[] {
  return (images ?? []).flatMap((im) => {
    const url = im?.asset?.url;
    if (!url) return [];
    const hs = im.hotspot;
    return [
      {
        src: sanityImageLoader({ src: url, width: BOX * 2, quality: 70 }),
        ratio: im.asset?.metadata?.dimensions?.aspectRatio || 1.5,
        position: hs ? `${(hs.x ?? 0.5) * 100}% ${(hs.y ?? 0.5) * 100}%` : "center",
      },
    ];
  });
}

const size = (r: number) => (r >= 1 ? { w: BOX, h: Math.round(BOX / r) } : { w: Math.round(BOX * r), h: BOX });

export default function PhotoTrail({ photos, cardKey, moving }: { photos: TrailPhoto[]; cardKey: string; moving: boolean }) {
  // The carousel renders on the client only, so the DOM is there on the first render.
  const [host] = useState(() => document.querySelector<HTMLElement>(".artist"));
  const [enabled] = useState(() => matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [over, setOver] = useState(false);
  // Flip-book position per front card: a new front card starts at its first photo.
  const [at, setAt] = useState({ key: cardKey, i: 0 });
  const index = at.key === cardKey ? at.i : 0;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !enabled || photos.length === 0) return;
    const qx = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const qy = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    let lx = NaN, ly = NaN, travel = 0, inside = false;
    const place = (cx: number, cy: number, snap: boolean) => {
      // Centred under the pointer; above it when there is no room below; inside the viewport.
      const below = cy + GAP + BOX + 12 <= innerHeight;
      const px = Math.min(Math.max(12, cx - BOX / 2), innerWidth - BOX - 12);
      const py = below ? cy + GAP : Math.max(12, cy - GAP - BOX);
      if (snap) gsap.set(el, { x: px, y: py });
      qx(px);
      qy(py);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = !!(e.target as Element | null)?.closest?.('[data-transition="front-card"]');
      if (now !== inside) {
        inside = now;
        setOver(now);
        if (now) place(e.clientX, e.clientY, true);
      }
      if (inside) {
        if (!Number.isNaN(lx)) travel += Math.hypot(e.clientX - lx, e.clientY - ly);
        if (travel >= STEP) {
          const n = Math.floor(travel / STEP);
          travel -= n * STEP;
          setAt((a) => ({ key: cardKey, i: ((a.key === cardKey ? a.i : 0) + n) % photos.length }));
        }
        place(e.clientX, e.clientY, false);
      }
      lx = e.clientX;
      ly = e.clientY;
    };
    const off = () => {
      inside = false;
      setOver(false);
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", off);
    document.documentElement.addEventListener("mouseleave", off);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", off);
      document.documentElement.removeEventListener("mouseleave", off);
    };
  }, [enabled, host, photos.length, cardKey]);

  if (!host || !enabled || photos.length === 0) return null;
  const on = over && !moving;
  return createPortal(
    <div
      ref={box}
      aria-hidden="true"
      data-photo-trail=""
      data-on={on ? "" : undefined}
      className="fixed left-0 top-0 pointer-events-none"
      style={{ width: BOX, height: BOX, zIndex: 46, opacity: on ? 1 : 0, transition: "opacity .25s ease" }}
    >
      {photos.map((p, i) => {
        const { w, h } = size(p.ratio);
        const shown = i === index;
        return (
          // Every miniature is mounted (preloaded) and the swap is instant: a flip-book, not a crossfade.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.src}
            src={p.src}
            alt=""
            width={w}
            height={h}
            decoding="async"
            data-active={shown ? "" : undefined}
            className="absolute rounded-[4px] object-cover bg-black shadow-[0_18px_50px_rgb(0_0_0/0.5)]"
            style={{
              left: (BOX - w) / 2,
              top: 0,
              width: w,
              height: h,
              objectPosition: p.position,
              visibility: shown ? "visible" : "hidden",
            }}
          />
        );
      })}
    </div>,
    host,
  );
}
