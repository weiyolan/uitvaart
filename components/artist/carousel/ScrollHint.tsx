"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";

export default function ScrollHint({ visible }: { visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useAppContext();

  useGSAP(
    () => {
      if (!ref.current) return;
      gsap.to(ref.current, {
        autoAlpha: visible ? 1 : 0,
        duration: 0.6,
        ease: "power2.out",
      });
    },
    { dependencies: [visible] },
  );

  return (
    <div
      ref={ref}
      data-transition="scroll-hint"
      className="fixed  top-4 left-1/2 md:left-auto md:top-1/2  md:right-4 -translate-x-1/2 md:translate-x-0 md:-translate-y-1/2 z-40  md:pr-10 pointer-events-none"
    >
      <div className="flex items-center gap-2 font-mono text-xs text-foreground">
        <span>{t.homeScroll}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="animate-bounce">
          <path d="M6 2L6 10M6 10L2 6M6 10L10 6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
