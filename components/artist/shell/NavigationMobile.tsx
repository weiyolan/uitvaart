"use client";
/* Phone navigation: the wordmark + one contact-card icon. No hamburger: the links it used to
   hold (Privé · Corporate · language) sit at the bottom of the contact sheet. Both fade out
   while scrolling, so the photos get the whole screen. */
import { useEffect, useRef, useState } from "react";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";
import LangSwitch from "./LangSwitch";
import Contact from "./Contact";
import { navTargets } from "./nav-links";

export default function NavigationMobile() {
  const { locale, t } = useAppContext();
  const targets = navTargets(locale);
  const [visible, setVisible] = useState(true);
  const barRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Hide while scrolling, show again when it stops
  useEffect(() => {
    const observer = Observer.create({
      target: window,
      type: "scroll",
      preventDefault: false,
      onChangeY: () => {
        setVisible(false);
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(() => setVisible(true), 300);
      },
    });
    return () => {
      observer.kill();
      clearTimeout(scrollTimerRef.current);
    };
  }, []);

  useGSAP(
    () => {
      if (barRef.current) gsap.to(barRef.current, { autoAlpha: visible ? 1 : 0, duration: 0.2, ease: "power2.out" });
    },
    { dependencies: [visible] },
  );

  return (
    <div ref={barRef} data-transition="nav" className="fixed font-sans w-full top-0 z-[2000] force-dark h-[50px] flex items-center justify-between pl-5 pr-2 pointer-events-none">
      <a href={targets.site} className="font-serif font-black text-foreground text-xl leading-none tracking-tight pointer-events-auto [text-shadow:0_1px_10px_rgb(0_0_0/0.45)]">
        Milo Weiler
      </a>
      <Contact
        icon
        className="pointer-events-auto [filter:drop-shadow(0_1px_6px_rgb(0_0_0/0.5))]"
        footer={
          <nav aria-label={t.navAria} className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/75">
            <span className="flex gap-4">
              <a href={targets.prive} className="hover:text-foreground">
                {t.navPrive}
              </a>
              <a href={targets.corporate} className="hover:text-foreground">
                {t.navCorporate}
              </a>
            </span>
            <LangSwitch className="text-[11px]" />
          </nav>
        }
      />
    </div>
  );
}
