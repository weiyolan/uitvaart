"use client";
import { useEffect, useRef, useState } from "react";
import ProjectPictures from "./ProjectPictures";
import ProjectPicture from "./ProjectPicture";
import Layout from "./Layout";
import { gsap, Draggable, InertiaPlugin } from "./lib/gsap";
import { useAppContext } from "./context/ArtistApp";
import type { ArtistImage } from "./SanityImage";

// ms without pointer movement before the immersive toggle and the cursor ring fade out
const IDLE_MS = 2200;
// Every overlay control fades with this (hide / show).
const FADE = "transition-opacity duration-500 ease-out";

type ImageMeta = ArtistImage & { asset?: { metadata?: { dimensions?: { width?: number | null; height?: number | null } | null } | null } | null };

export default function ProjectCarousel({
  title,
  date,
  images,
  open,
  visibleItem,
  nextVisibility,
  prevVisibility,
  handleVisibility,
  closeModal,
  onDragActiveChange,
  onZoomActiveChange,
}: {
  title: string;
  date?: string | null;
  images: ArtistImage[];
  open: boolean;
  visibleItem: boolean[];
  nextVisibility: () => void;
  prevVisibility: () => void;
  handleVisibility: (i: number) => void;
  closeModal: () => void;
  onDragActiveChange?: (v: boolean) => void;
  onZoomActiveChange?: (v: boolean) => void;
}) {
  const { t } = useAppContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Draggable | null>(null);
  // Immersive mode (top-right toggle / F): only the photo and the toggle stay; the choice holds while the page is open.
  const [immersiveOn, setImmersive] = useState(false);
  const immersive = open && immersiveOn;
  const immersiveRef = useRef(immersive);
  immersiveRef.current = immersive;
  // In immersive mode the toggle (and the cursor ring) fade out too after IDLE_MS without pointer movement.
  const [idle, setIdle] = useState(false);
  const hideAll = immersive && idle;
  useEffect(() => {
    if (!immersive) return;
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    };
    timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [immersive]);
  const toggleImmersive = () => {
    setIdle(false);
    setImmersive((v) => !v);
  };

  // While a photo is zoomed: suspend the sheet's vertical drag-to-dismiss and let
  // the page suspend its swipe-to-navigate, so pan gestures stay on the image.
  const onZoomActiveChangeRef = useRef(onZoomActiveChange);
  onZoomActiveChangeRef.current = onZoomActiveChange;
  function handleZoomActive(v: boolean) {
    const d = dragRef.current;
    if (d) {
      if (v) d.disable();
      else d.enable();
    }
    onZoomActiveChangeRef.current?.(v);
  }

  // Keep latest callbacks without re-subscribing effects every render
  const closeModalRef = useRef(closeModal);
  closeModalRef.current = closeModal;
  const onDragActiveChangeRef = useRef(onDragActiveChange);
  onDragActiveChangeRef.current = onDragActiveChange;
  const navRef = useRef({ prevVisibility, nextVisibility });
  navRef.current = { prevVisibility, nextVisibility };
  const visibleRef = useRef(visibleItem);
  visibleRef.current = visibleItem;
  const lastFocusRef = useRef<Element | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeIndex = visibleItem ? visibleItem.indexOf(true) : -1;
  const dialogLabel = t.projectGallery.replace("{title}", title);

  const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Subtle photo metadata (mono font): "NN / NN · year · W×H"
  const totalImages = images.length;
  const activeDims = (images[activeIndex] as ImageMeta | undefined)?.asset?.metadata?.dimensions;
  const projectYear = date ? String(date).slice(0, 4) : null;
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const metaText = [activeIndex >= 0 ? `${pad2(activeIndex + 1)} / ${pad2(totalImages)}` : null, projectYear, activeDims?.width && activeDims?.height ? `${activeDims.width}×${activeDims.height}` : null].filter(Boolean).join("   ·   ");

  // Animated close (X / Esc / click-outside): slide the sheet down a touch while the
  // whole modal — including the big picture — fades out, then unmount.
  function animatedClose() {
    const container = containerRef.current;
    const sheet = sheetRef.current;
    const done = () => closeModalRef.current();
    if (!container || !sheet) {
      done();
      return;
    }
    if (prefersReduced()) {
      gsap.set(container, { autoAlpha: 0 });
      done();
      return;
    }
    gsap.killTweensOf([container, sheet, backdropRef.current]);
    gsap
      .timeline({ onComplete: done })
      .to(sheet, { y: 44, duration: 0.42, ease: "power2.in" }, 0)
      .to(container, { opacity: 0, duration: 0.4, ease: "power2.in" }, 0.04);
  }
  const toggleImmersiveRef = useRef(toggleImmersive);
  toggleImmersiveRef.current = toggleImmersive;
  const animatedCloseRef = useRef(animatedClose);
  animatedCloseRef.current = animatedClose;

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        // Esc first brings the controls back, a second Esc closes.
        if (immersiveRef.current) setImmersive(false);
        else animatedCloseRef.current();
      } else if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey) toggleImmersiveRef.current(); else if (e.key === "ArrowLeft") navRef.current.prevVisibility();
      else if (e.key === "ArrowRight") navRef.current.nextVisibility();
      else if (e.key === "Tab") {
        const c = containerRef.current;
        if (!c) return;
        const f = c.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"]), [role="button"]');
        if (!f.length) return;
        const first = f[0],
          last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Open: slide the sheet up with a fade (modal entrance), fade the active photo in,
  // grow the grabber from a dot into a bar, stagger the thumbnails in from the centre,
  // then wire up Draggable + InertiaPlugin swipe-to-dismiss and trap focus.
  useEffect(() => {
    const container = containerRef.current;
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const handle = handleRef.current;
    if (!open || !container || !sheet || !backdrop) return;

    const reduced = prefersReduced();
    const ih = window.innerHeight;
    const closeDist = ih * 0.25;
    lastFocusRef.current = document.activeElement;

    const backdropTo = gsap.quickTo(backdrop, "opacity", { duration: 0.12, ease: "none" });

    const idx = visibleRef.current.indexOf(true);
    const imgs = sheet.querySelectorAll('[class*="mainPicture-"]');
    const img = sheet.querySelector(`.mainPicture-${idx}`);
    const thumbs = sheet.querySelectorAll(".picture-thumb");

    // Base (pre-animation) state.
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(imgs, { autoAlpha: 0 });
    if (reduced) {
      gsap.set(container, { autoAlpha: 1 });
      gsap.set(sheet, { y: 0 });
      if (img) gsap.set(img, { autoAlpha: 1 });
      if (handle) gsap.set(handle, { width: 44 });
      gsap.set(thumbs, { autoAlpha: 1 });
    } else {
      gsap.set(container, { visibility: "visible", opacity: 0 }); // visible but transparent; the timeline fades it in
      gsap.set(sheet, { y: 52 });
      if (handle) gsap.set(handle, { width: 6 });
      gsap.set(thumbs, { autoAlpha: 0 });
    }

    // Run the entrance on the next frame so the photo + thumbnails are laid out first.
    let openTl: gsap.core.Timeline | undefined;
    const openRaf = requestAnimationFrame(() => {
      if (reduced) return;
      openTl = gsap.timeline();
      openTl.fromTo(container, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0).to(sheet, { y: 0, duration: 0.6, ease: "power3.out" }, 0);
      if (img) openTl.to(img, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0.08);
      if (handle) openTl.to(handle, { width: 44, duration: 0.4, ease: "power2.out" }, 0.32);
      if (thumbs.length) openTl.to(thumbs, { autoAlpha: 1, duration: 0.4, ease: "power2.out", stagger: { each: 0.05, from: idx } }, 0.28);
    });

    const focusRaf = requestAnimationFrame(() => {
      const btn = container.querySelector("button");
      (btn || container).focus({ preventScroll: true });
    });

    // Swipe / flick-to-dismiss via Draggable (+ InertiaPlugin for velocity).
    InertiaPlugin.track(sheet, "y");
    const created = Draggable.create(sheet, {
      type: "y",
      lockAxis: true,
      inertia: false,
      dragClickables: false,
      allowContextMenu: true,
      edgeResistance: 0.92,
      bounds: { minY: 0, maxY: ih },
      cursor: "grab",
      activeCursor: "grabbing",
      onDragStart() {
        onDragActiveChangeRef.current?.(true);
        gsap.set(sheet, { willChange: "transform" });
      },
      onDrag(this: Draggable) {
        backdropTo(1 - Math.min((this.y / closeDist) * 0.85, 0.85));
      },
      onRelease(this: Draggable) {
        onDragActiveChangeRef.current?.(false);
        let vy = 0;
        try {
          vy = InertiaPlugin.getVelocity(sheet, "y");
        } catch {}
        const dismiss = this.y > closeDist || (!reduced && vy > 900);
        if (dismiss) {
          gsap.to(sheet, { y: ih, duration: 0.32, ease: "power2.in", force3D: true });
          gsap.to([backdrop, container], { opacity: 0, duration: 0.32, ease: "power2.in", onComplete: () => closeModalRef.current() });
        } else {
          gsap.to(sheet, { y: 0, duration: 0.5, ease: "power3.out", force3D: true, onComplete: () => gsap.set(sheet, { willChange: "auto" }) });
          gsap.to(backdrop, { opacity: 1, duration: 0.35, ease: "power3.out" });
        }
      },
    });
    const drag = created && created[0];
    dragRef.current = drag;

    return () => {
      cancelAnimationFrame(openRaf);
      cancelAnimationFrame(focusRaf);
      openTl?.kill();
      onDragActiveChangeRef.current?.(false);
      drag?.kill();
      dragRef.current = null;
      try {
        InertiaPlugin.untrack(sheet, "y");
      } catch {}
      gsap.killTweensOf([container, sheet, backdrop]);
      gsap.set(sheet, { clearProps: "transform,willChange" });
      gsap.set(container, { clearProps: "opacity,visibility" });
      gsap.set(backdrop, { clearProps: "opacity" });
      if (handle) gsap.set(handle, { clearProps: "width" });
      const last = lastFocusRef.current as HTMLElement | null;
      if (last && last.focus) last.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      // While closed, keep its buttons out of the Tab order and away from screen readers.
      inert={!open}
      data-ui-hidden={hideAll ? "" : undefined}
      className={`carouselContainer focus:outline-hidden w-full h-[100dvh] z-[100] fixed overscroll-y-none overflow-y-hidden top-0 left-0 invisible opacity-0 text-foreground ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      onPointerDownCapture={(e) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        const p = pointerStartRef.current;
        const moved = p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10;
        if (!moved && (e.target === sheetRef.current || e.target === backdropRef.current)) animatedClose();
      }}>
      <div ref={backdropRef} aria-hidden className="absolute inset-0 bg-background" />
      <div aria-hidden className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-500" style={{ opacity: immersive ? 1 : 0 }} />
      {/* The photo takes the whole screen; every control floats on top of it (with soft scrims) and
          immersive mode only fades them out, so nothing moves. */}
      <Layout cardSection className="carouselContainer relative h-full !px-0">
        <div className="carouselContainer relative w-full h-full border-0">
          <div ref={sheetRef} id="carouselContainer" className="relative overflow-x-hidden w-full h-full">
            <div aria-hidden className={`absolute top-0 inset-x-0 h-24 z-[2] pointer-events-none bg-gradient-to-b from-black/55 to-transparent ${FADE} ${immersive ? "opacity-0" : ""}`} />
            {/* Drag affordance: grows from a round dot into a rounded grabber bar on open */}
            <div aria-hidden className={`absolute top-2 mobm:top-3 left-1/2 -translate-x-1/2 z-[3] pointer-events-none ${FADE} ${immersive ? "opacity-0" : ""}`}>
              <div ref={handleRef} className="w-10 mobm:w-12 h-1.5 rounded-full bg-foreground/40" />
            </div>
            {/* Subtle photo metadata (number · year · dimensions) */}
            {metaText && (
              <div aria-hidden className={`absolute top-3 mobm:top-4 left-3 sm:left-5 z-[3] font-mono text-[10px] sm:text-xs tracking-wide text-foreground/70 pointer-events-none ${FADE} ${immersive ? "opacity-0" : ""}`}>
                {metaText}
              </div>
            )}
            <ProjectPicture
              images={images}
              visibleItem={visibleItem}
              nextVisibility={nextVisibility}
              prevVisibility={prevVisibility}
              onZoomActiveChange={handleZoomActive}
              open={open}
              immersive={immersive}
            />
            {/* Thumbnail strip, floating over the bottom of the photo. */}
            <div
              className={`absolute bottom-0 inset-x-0 z-[3] pt-10 pb-1 lg:pb-2 px-2 lg:px-5 bg-gradient-to-t from-black/70 via-black/35 to-transparent ${FADE} ${immersive ? "opacity-0 pointer-events-none" : ""}`}
              inert={immersive}
            >
              <ProjectPictures images={images} handleVisibility={handleVisibility} visibleItem={visibleItem} />
            </div>
          </div>

          <div className="fixed top-0 right-0 z-[4] flex">
            <button
              type="button"
              title={immersive ? t.projectImmersiveExit : t.projectImmersive}
              aria-label={immersive ? t.projectImmersiveExit : t.projectImmersive}
              aria-pressed={immersive}
              data-immersive-toggle=""
              onClick={toggleImmersive}
              className={`flex justify-center items-center w-[50px] h-[50px] ${FADE} focus:outline-hidden focus-visible:opacity-100 ${hideAll ? "opacity-0" : immersive ? "opacity-50 hover:opacity-100" : "opacity-80 hover:opacity-100"}`}
            >
              <svg className="w-[17px] sm:w-[19px]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {immersive ? (
                  // Corners pointing in: bring the controls back.
                  <path d="M7 2.5V7H2.5M13 2.5V7h4.5M7 17.5V13H2.5M13 17.5V13h4.5" />
                ) : (
                  // Corners pointing out: immersive.
                  <path d="M2.5 7V2.5H7M17.5 7V2.5H13M2.5 13v4.5H7M17.5 13v4.5H13" />
                )}
              </svg>
            </button>
            <button
              title={t.projectClose}
              aria-label={t.projectClose}
              onClick={animatedClose}
              tabIndex={immersive ? -1 : undefined}
              aria-hidden={immersive || undefined}
              className={`flex justify-center items-center w-[50px] h-[50px] ${FADE} ${immersive ? "opacity-0 pointer-events-none" : ""}`}
            >
              <svg className="w-[17px] sm:w-[20px]" viewBox="0 0 23 23">
                <path d="M 3 16.5 L 17 2.5" fill="transparent" strokeWidth="2.5" stroke="currentColor" strokeLinecap="round" />
                <path d="M 3 2.5 L 17 16.346" fill="transparent" strokeWidth="2.5" stroke="currentColor" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </Layout>
    </div>
  );
}
