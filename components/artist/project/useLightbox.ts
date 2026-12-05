"use client";
/* Lightbox controller of the project page (old src/pages/[category]/[slug].js, lines ~36–224).
   - URL-driven: `?photo=N` (1-based ordinal over [mainImage, ...otherImages]) via
     history.pushState / replaceState (Next syncs these with useSearchParams). Opening pushes,
     moving between photos replaces, browser Back closes.
   - Lenis is stopped while open; `data-lightbox` is set on the `.artist` element.
   - Horizontal swipe / scroll gesture (GSAP Observer) = prev / next photo.
   - `vanish` cross-fade between photos. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLenis } from "lenis/react";
import { gsap, Observer } from "../lib/gsap";

type Direction = "left" | "right";

function vanish(index1: number, index2: number, direction: Direction) {
  const xAmount = 30;
  const scaleAmount = 0.95;
  gsap.killTweensOf(`.mainPicture-${index1}`);
  gsap.killTweensOf(`.mainPicture-${index2}`);
  return gsap
    .timeline({ autoRemoveChildren: true })
    .set(`.mainPicture-${index2}`, {
      x: () => (direction === "left" ? `${xAmount}` : `-${xAmount}`),
      scale: scaleAmount,
      borderRadius: 0,
    })
    .to(`.mainPicture-${index1}`, {
      x: () => (direction === "left" ? `-=${xAmount}` : `+=${xAmount}`),
      scale: scaleAmount,
      autoAlpha: 0,
      borderRadius: 0,
      ease: "expo.out",
      duration: 0.7,
    })
    .to(
      `.mainPicture-${index2}`,
      {
        x: 0,
        scale: 1,
        autoAlpha: 1,
        borderRadius: 5,
        ease: "expo.out",
        duration: 0.7,
      },
      "<+=0.1",
    );
}

function writePhoto(mode: "push" | "replace", photo: number | null) {
  const u = new URL(window.location.href);
  if (photo === null) u.searchParams.delete("photo");
  else u.searchParams.set("photo", String(photo));
  const url = u.pathname + u.search + u.hash;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function useLightbox(total: number) {
  const searchParams = useSearchParams();
  const lenis = useLenis();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const openRef = useRef(open);
  const currentRef = useRef(current);
  const didPushRef = useRef(false); // did WE push the open history entry this session?
  const written = useRef(new Set<string>()); // ?photo values we wrote ourselves (ignored when they echo back)
  const vanishRef = useRef<gsap.core.Timeline | null>(null);
  // Coordination for the carousel's drag-to-dismiss vs. the swipe-nav Observer, and zoom
  // (focus mode): pan gestures own the screen, so the swipe Observer must stand down.
  const dragActiveRef = useRef(false);
  const zoomActiveRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
    currentRef.current = current;
  });

  const visibleItem = useMemo(() => Array.from({ length: total }, (_, i) => i === current), [total, current]);

  const goTo = useCallback(
    (next: number, direction?: Direction) => {
      const cur = currentRef.current;
      if (next === cur) return;
      currentRef.current = next;
      setCurrent(next);
      vanishRef.current = vanish(cur, next, direction || (cur > next ? "right" : "left"));
      // Keep the URL in sync with the active photo while open. Use replace (not
      // push) so the browser Back button closes the modal rather than stepping
      // back through every photo.
      if (openRef.current) {
        written.current.add(String(next + 1));
        writePhoto("replace", next + 1);
      }
    },
    [],
  );
  const next = useCallback(() => goTo(currentRef.current === total - 1 ? 0 : currentRef.current + 1, "left"), [goTo, total]);
  const prev = useCallback(() => goTo(currentRef.current === 0 ? total - 1 : currentRef.current - 1, "right"), [goTo, total]);

  // Open the lightbox at a given image. Pushes ?photo=ordinal so the open modal is
  // shareable and the browser Back button closes it.
  const openAt = useCallback((index: number) => {
    currentRef.current = index;
    setCurrent(index);
    setOpen(true);
    didPushRef.current = true;
    written.current.add(String(index + 1));
    writePhoto("push", index + 1);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    written.current.clear();
    if (didPushRef.current) {
      didPushRef.current = false;
      window.history.back(); // pop our pushed entry -> back to the clean project URL
    } else {
      writePhoto("replace", null); // deep-linked open: just strip the param
    }
  }, []);

  // Sync modal state FROM the URL (?photo=N). Handles deep links / shared links and
  // browser Back/Forward: Back removes ?photo, which closes the modal here.
  useEffect(() => {
    const raw = searchParams.get("photo") ?? "";
    if (written.current.has(raw)) return; // echo of our own history write
    const ord = parseInt(raw, 10);
    const hasPhoto = Number.isInteger(ord) && ord >= 1 && ord <= total;
    if (hasPhoto) {
      const idx = ord - 1;
      if (idx !== currentRef.current) {
        currentRef.current = idx;
        setCurrent(idx);
      }
      if (!openRef.current) setOpen(true);
    } else {
      written.current.clear();
      if (openRef.current) {
        setOpen(false);
        didPushRef.current = false;
      }
    }
  }, [searchParams, total]);

  // Page scroll (Lenis) is frozen and the navbar hidden while the lightbox is open.
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const root = document.querySelector(".artist");
    root?.setAttribute("data-lightbox", "");
    return () => {
      root?.removeAttribute("data-lightbox");
      lenis?.start();
    };
  }, [open, lenis]);

  // Swipe / horizontal scroll gesture = prev / next photo (one navigation per gesture).
  const navRef = useRef({ prev, next });
  useEffect(() => {
    navRef.current = { prev, next };
  });
  useEffect(() => {
    if (!open) return;
    let navLock = false;
    const observer = Observer.create({
      target: window,
      ignore: ".project-pictures, .project-grid, .imageFill",
      type: "touch, scroll, pointer",
      preventDefault: false,
      // Yield to the carousel's vertical drag-to-dismiss or an active zoom/pan
      ignoreCheck: () => dragActiveRef.current || zoomActiveRef.current,
      onPress: () => {
        navLock = false;
      },
      onStop: () => {
        navLock = false;
      },
      onRight: () => {
        if (navLock) return;
        navLock = true;
        navRef.current.prev();
      },
      onLeft: () => {
        if (navLock) return;
        navLock = true;
        navRef.current.next();
      },
      lockAxis: true,
    });
    return () => observer.kill();
  }, [open]);

  useEffect(
    () => () => {
      vanishRef.current?.kill();
    },
    [],
  );

  return {
    open,
    visibleItem,
    openAt,
    close,
    next,
    prev,
    goTo,
    setDragActive: useCallback((v: boolean) => void (dragActiveRef.current = v), []),
    setZoomActive: useCallback((v: boolean) => void (zoomActiveRef.current = v), []),
  };
}
