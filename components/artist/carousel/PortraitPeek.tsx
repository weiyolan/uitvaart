"use client";
/* Milo's portrait, beside the cursor while it rests on one of his contact details (HomeContact):
   the same floating frame as the project flip-book (PhotoTrail). Any mouse/trackpad (also on touchscreen
   laptops, whose primary pointer can read "coarse"). With reduced motion it only fades in beside the
   pointer: no trailing, no clip/zoom reveal. Portalled to .artist; the cursor (z 10000) stays above. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "../lib/gsap";
import sanityImageLoader from "@/lib/sanity-image-loader";

export type PortraitImage = { hotspot?: { x?: number | null; y?: number | null } | null; asset?: { url?: string | null; metadata?: { dimensions?: { aspectRatio?: number | null } | null } | null } | null };

const LONG = 240; // px: the longer side

export default function PortraitPeek({ image, active, label }: { image: PortraitImage; active: boolean; label: string }) {
  // The carousel renders on the client only, so the DOM is there on the first render.
  const [host] = useState(() => document.querySelector<HTMLElement>(".artist"));
  const [enabled] = useState(() => matchMedia("(any-hover: hover) and (any-pointer: fine)").matches);
  const [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const box = useRef<HTMLDivElement>(null);
  const r = image.asset?.metadata?.dimensions?.aspectRatio || 0.8;
  const w = r >= 1 ? LONG : Math.round(LONG * r);
  const h = r >= 1 ? Math.round(LONG / r) : LONG;

  useEffect(() => {
    const el = box.current;
    if (!el || !enabled) return;
    const qx = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const qy = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    let first = true;
    const move = (e: MouseEvent) => {
      // Beside the pointer, towards the middle of the screen: the details sit on the edges and stay readable.
      const side = e.clientX > innerWidth / 2 ? -1 : 1;
      const px = Math.min(Math.max(w / 2 + 12, e.clientX + side * (w / 2 + 28)), innerWidth - w / 2 - 12);
      const py = Math.min(Math.max(h / 2 + 12, e.clientY), innerHeight - h / 2 - 12);
      if (first || still) {
        gsap.set(el, { x: px, y: py });
        first = false;
        return;
      }
      qx(px);
      qy(py);
    };
    addEventListener("mousemove", move, { passive: true });
    return () => removeEventListener("mousemove", move);
  }, [enabled, still, w, h]);

  const url = image.asset?.url;
  if (!host || !enabled || !url) return null;
  const hs = image.hotspot;
  return createPortal(
    <div ref={box} aria-hidden="true" data-portrait-peek="" data-on={active ? "" : undefined} className="fixed left-0 top-0 w-0 h-0 pointer-events-none" style={{ zIndex: 46, opacity: active ? 1 : 0, transition: "opacity .3s ease" }}>
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[4px] bg-black shadow-[0_18px_50px_rgb(0_0_0/0.5)]"
        style={{ width: w, height: h, clipPath: active || still ? "inset(0 0 0 0)" : "inset(12% 12% 12% 12%)", transition: still ? "none" : "clip-path .5s cubic-bezier(.22,1,.36,1)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sanityImageLoader({ src: url, width: LONG * 2, quality: 75 })}
          alt=""
          decoding="async"
          className="block w-full h-full object-cover"
          style={{ objectPosition: hs ? `${(hs.x ?? 0.5) * 100}% ${(hs.y ?? 0.5) * 100}%` : "center", scale: active || still ? "1" : "1.15", transition: still ? "none" : "scale .7s cubic-bezier(.22,1,.36,1)" }}
        />
        <span className="absolute left-2.5 bottom-2 right-2.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">{label}</span>
      </div>
    </div>,
    host,
  );
}
