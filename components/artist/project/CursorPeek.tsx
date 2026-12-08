"use client";
/* The previous / next project's cover, floating just under the cursor while it rests on the
   "Previous" / "Next" link of the project hero. Fine pointers only; trails the pointer slightly
   (gsap.quickTo). Portalled to .artist (the hero clips its overflow). The cursor (z 10000) stays above. */
import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "../lib/gsap";
import { urlFor } from "@/sanity/lib/image";
import type { ArtistImage } from "../SanityImage";

export type Peek = "prev" | "next" | null;
type Item = { slug: string; title: string; image: ArtistImage | null };

const W = 260; // px; 3:2
const H = Math.round((W * 2) / 3);
const GAP = 26; // px between the pointer and the picture's top edge

const CursorPeek = forwardRef<HTMLDivElement, { active: Peek; prev: Item; next: Item }>(function CursorPeek({ active, prev, next }, ref) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [fine, setFine] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHost(document.querySelector<HTMLElement>(".artist"));
    setFine(matchMedia("(pointer: fine)").matches);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !fine) return;
    const x = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
    let first = true;
    const move = (e: MouseEvent) => {
      // Centred under the pointer, kept inside the viewport (the "Next" link sits at the right edge).
      const px = Math.min(Math.max(12, e.clientX - W / 2), innerWidth - W - 12);
      const py = Math.min(e.clientY + GAP, innerHeight - H - 12);
      if (first) {
        gsap.set(el, { x: px, y: py });
        first = false;
      }
      x(px);
      y(py);
    };
    addEventListener("mousemove", move, { passive: true });
    return () => removeEventListener("mousemove", move);
  }, [fine, host]);

  if (!host || !fine) return null;
  const on = !!active;
  return createPortal(
    <div
      ref={(el) => {
        box.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      aria-hidden="true"
      data-cursor-peek=""
      className="fixed left-0 top-0 pointer-events-none"
      style={{ width: W, zIndex: 46, opacity: on ? 1 : 0, transition: "opacity .3s ease" }}
    >
      {(["prev", "next"] as const).map((k) => {
        const it = k === "prev" ? prev : next;
        const shown = active === k;
        const hs = it.image?.hotspot;
        return (
          <div
            key={k}
            data-peek-frame=""
            data-active={shown ? "" : undefined}
            className="absolute left-0 top-0 overflow-hidden rounded-[4px] bg-black shadow-[0_18px_50px_rgb(0_0_0/0.5)]"
            style={{
              width: W,
              height: H,
              opacity: shown ? 1 : 0,
              clipPath: shown ? "inset(0 0 0 0)" : "inset(12% 12% 12% 12%)",
              transition: "opacity .35s ease, clip-path .5s cubic-bezier(.22,1,.36,1)",
            }}
          >
            {it.image?.asset ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={urlFor(it.image as never).width(W * 2).height(H * 2).fit("crop").auto("format").quality(75).url()}
                alt=""
                width={W}
                height={H}
                loading="eager"
                decoding="async"
                className="block w-full h-full object-cover"
                style={{
                  objectPosition: hs ? `${(hs.x ?? 0.5) * 100}% ${(hs.y ?? 0.5) * 100}%` : "center",
                  scale: shown ? "1" : "1.15",
                  transition: "scale .7s cubic-bezier(.22,1,.36,1)",
                }}
              />
            ) : null}
            <span className="absolute left-2.5 bottom-2 right-2.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">{it.title}</span>
          </div>
        );
      })}
    </div>,
    host,
  );
});

export default CursorPeek;
