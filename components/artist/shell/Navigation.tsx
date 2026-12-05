"use client";
/* Port of the old Navigation.jsx (desktop). About/Contact are replaced by Privé/Corporate. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";
import LangSwitch from "./LangSwitch";
import ThemeToggle from "./ThemeToggle";
import { navTargets } from "./nav-links";

export default function Navigation() {
  const { locale, categories, categoryShortLabels, categoryLabels, t } = useAppContext();
  const pathname = usePathname();
  const targets = navTargets(locale);
  const [hiding, setHiding] = useState(false);
  const hasPlayedIntro = useRef(false);
  const navRef = useRef<HTMLElement>(null);
  const forceDark = pathname === targets.home;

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
    return () => observer.kill();
  }, []);

  // Hide/show animation
  useGSAP(
    () => {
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

  const cats = categories.filter((c) => c.slug);

  return (
    <nav ref={navRef} aria-label={t.navAria} data-transition="nav" className={`fixed w-full font-sans top-0 z-50 pointer-events-none ${forceDark ? "force-dark" : ""}`}>
      <div className="relative flex items-center justify-between mx-8 mt-2 px-4 py-2">
        {/* Wordmark */}
        <a href={targets.site} className="pointer-events-auto font-serif font-black text-foreground text-xl md:text-2xl leading-none tracking-tight">
          Milo Weiler
        </a>

        {/* Center links */}
        <div className="absolute left-1/2 -translate-x-1/2 inline-flex items-center gap-10 pointer-events-auto">
          <div className="relative group">
            <NavButton text={t.navHome} to={targets.home} selected={pathname.startsWith(targets.home)} />
            <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
              <div className="bg-background/50 backdrop-blur-sm rounded-lg py-3 px-5 flex flex-col gap-1 min-w-[200px] shadow-xl">
                {cats.map((c) => (
                  <DropdownItem key={c.slug} text={categoryShortLabels?.[c.slug!] || categoryLabels?.[c.slug!] || c.slug!} to={`${targets.home}/${c.slug}`} selected={pathname.startsWith(`${targets.home}/${c.slug}`)} />
                ))}
              </div>
            </div>
          </div>
          <NavButton text={t.navPrive} to={targets.prive} external />
          <NavButton text={t.navCorporate} to={targets.corporate} external />
        </div>

        {/* Theme + Language */}
        <div className="flex items-center gap-4 pointer-events-auto">
          <ThemeToggle />
          <LangSwitch className="text-xs md:text-sm" />
        </div>
      </div>
    </nav>
  );
}

function DropdownItem({ text, to, selected }: { text: string; to: string; selected: boolean }) {
  return (
    <Link href={to} className={`block py-1.5 px-2 rounded-sm text-sm  transition-colors duration-150 ${selected ? "font-semibold" : "font-normal"} text-foreground hover:bg-foreground/10`}>
      {text}
    </Link>
  );
}

function NavButton({ text, to, selected = false, external = false }: { text: string; to: string; selected?: boolean; external?: boolean }) {
  const [hover, setHover] = useState(false);
  const lineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!lineRef.current) return;
      gsap.to(lineRef.current, {
        scaleX: hover || selected ? 1 : 0,
        borderColor: hover || selected ? "currentColor" : "transparent",
        duration: 0.2,
      });
    },
    { dependencies: [hover, selected] },
  );

  const props = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    onFocus: () => setHover(true),
    onBlur: () => setHover(false),
    className: "relative block w-[7rem] text-center  font-normal text-foreground",
    href: to,
  };
  const inner = (
    <div className="w-fit mx-auto">
      {text}
      <div ref={lineRef} className="border-b mx-auto border-foreground w-full origin-left scale-x-0" />
    </div>
  );
  // Privé / Corporate are other chapters with their own stylesheet: a real navigation.
  return external ? <a {...props}>{inner}</a> : <Link {...props}>{inner}</Link>;
}
