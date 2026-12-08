"use client";
/* Card → project page: the clicked picture grows from where it is to the full screen while the
   project page loads, then dissolves into that page's own hero photo once it has loaded
   (ProjectHero calls pageReady()). Imperative + appended to <body>, so it survives the route change.
   z-index 45: above the page (and the carousel rail, z-40), below the nav (z-50) and the cursor. */
import { gsap } from "./gsap";

let layer: HTMLDivElement | null = null;
let grown: Promise<void> = Promise.resolve();
let safety = 0;

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function remove(el: HTMLDivElement | null) {
  if (!el) return;
  gsap.killTweensOf(el);
  el.remove();
}

/** Grow `from` (the clicked picture's box) to the full viewport. `src` = an already loaded image URL. */
export function flyToFullscreen({ from, src, lqip, position = "center", radius = 6 }: { from: DOMRect; src: string; lqip?: string | null; position?: string; radius?: number }) {
  remove(layer);
  window.clearTimeout(safety);
  if (reduced() || !src) {
    layer = null;
    return;
  }
  const el = document.createElement("div");
  el.dataset.pageTransition = "";
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    zIndex: "45",
    overflow: "hidden",
    borderRadius: `${radius}px`,
    pointerEvents: "none",
    background: lqip ? `#000 url(${lqip}) ${position} / cover no-repeat` : "#000",
    willChange: "left, top, width, height",
  });
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  Object.assign(img.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" });
  el.append(img);
  document.body.append(el);
  layer = el;
  grown = new Promise((resolve) => {
    gsap.to(el, { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, borderRadius: 0, duration: 0.85, ease: "expo.inOut", onComplete: resolve });
    gsap.fromTo(img, { scale: 1 }, { scale: 1.04, duration: 0.85, ease: "expo.inOut" });
  });
  // The page never reported ready (error, slow network): don't cover it forever.
  safety = window.setTimeout(() => pageReady(), 8000);
}

/** True while a picture is covering the screen (the hero then waits for it before revealing its title). */
export const isFlying = () => !!layer;

/** The project page's own photo is there: dissolve the flying picture into it.
    Resolves when the dissolve starts (= when the page may reveal its title). */
export function pageReady(): Promise<void> {
  const el = layer;
  if (!el) return Promise.resolve();
  layer = null;
  window.clearTimeout(safety);
  return grown.then(() => {
    gsap.to(el, { autoAlpha: 0, duration: 0.7, ease: "power2.inOut", onComplete: () => remove(el) });
  });
}

/** Drop the layer at once (e.g. the user navigated elsewhere). */
export function cancelFlight() {
  window.clearTimeout(safety);
  remove(layer);
  layer = null;
}
