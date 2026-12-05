"use client";
/* Old _app.js: one persistent Lenis instance whose raf is driven by the GSAP ticker (lagSmoothing off), so
   Lenis and ScrollTrigger share one clock; ScrollTrigger.update runs on every Lenis scroll (ScrollTriggerSync). */
import { useEffect, useRef, type ReactNode } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { gsap, ScrollTrigger } from "./../lib/gsap";

export default function ArtistLenis({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  useEffect(() => {
    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(update);
      gsap.ticker.lagSmoothing(500, 33); // gsap default, restored when leaving the chapter
    };
  }, []);
  return (
    <ReactLenis root ref={lenisRef} options={{ autoRaf: false, wheelMultiplier: 0.9 }}>
      <ScrollTriggerSync />
      {children}
    </ReactLenis>
  );
}

// Keep GSAP ScrollTrigger in sync with the global Lenis scroll.
function ScrollTriggerSync() {
  useLenis(() => ScrollTrigger.update());
  return null;
}
