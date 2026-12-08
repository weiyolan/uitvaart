"use client";
/* Desktop navigation: wordmark (→ selection page) + Contact (which holds the language switch). No chapter links:
   inside a project the only way around is the "← All projects" link on the photo. */
import { useEffect, useRef, useState } from "react";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";
import Contact from "./Contact";
import { navTargets } from "./nav-links";
import { setNavHidden } from "../lib/navVisibility";

export default function Navigation() {
  const { locale, t } = useAppContext();
  const targets = navTargets(locale);
  const [hiding, setHiding] = useState(false);
  const hasPlayedIntro = useRef(false);
  const navRef = useRef<HTMLElement>(null);

  // Intro animation — runs once
  useGSAP(() => {
    if (hasPlayedIntro.current || !navRef.current) return;
    hasPlayedIntro.current = true;
    gsap.fromTo(navRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power2.out" });
  }, []);

  // Scroll observer — hide on down, show on up
  useEffect(() => {
    const observer = Observer.create({
      target: window,
      type: "scroll",
      preventDefault: false,
      tolerance: 70,
      onDown: () => setHiding(true),
      onUp: () => setHiding(false),
      lockAxis: true,
    });
    return () => {
      observer.kill();
      setNavHidden(false);
    };
  }, []);

  // Hide/show animation
  useGSAP(
    () => {
      setNavHidden(hiding);
      if (!navRef.current) return;
      gsap.to(navRef.current, {
        autoAlpha: hiding ? 0 : 1,
        y: hiding ? -20 : 0,
        duration: 0.3,
        ease: "power2.out",
      });
    },
    { dependencies: [hiding] },
  );

  return (
    <nav ref={navRef} aria-label={t.navAria} data-transition="nav" className="fixed w-full font-sans top-0 z-50 pointer-events-none force-dark">
      <div className="relative flex items-center justify-between mx-8 mt-2 px-4 py-2">
        {/* Wordmark */}
        <a href={targets.site} className="pointer-events-auto font-serif font-black text-foreground text-xl md:text-2xl leading-none tracking-tight">
          Milo Weiler
        </a>

        {/* Contact */}
        <div className="flex items-center gap-5 pointer-events-auto">
          <Contact />
        </div>
      </div>
    </nav>
  );
}
