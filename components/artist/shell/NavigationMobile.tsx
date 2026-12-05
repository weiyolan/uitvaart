"use client";
/* Port of the old NavigationMobile.jsx. About/Contact are replaced by Privé/Corporate. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, Observer, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";
import NavToggle from "./NavToggle";
import LangSwitch from "./LangSwitch";
import ThemeToggle from "./ThemeToggle";
import { navTargets } from "./nav-links";

export default function NavigationMobile() {
  const { locale, categories, categoryShortLabels, categoryLabels, t } = useAppContext();
  const pathname = usePathname();
  const targets = navTargets(locale);
  // The menu is open "at" a path: navigating anywhere closes it (old: routeChangeStart).
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === pathname;
  const [toggleVisible, setToggleVisible] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const forceDark = pathname === targets.home;

  // Scroll lock when menu open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Hide hamburger while scrolling, show when stopped
  useEffect(() => {
    if (menuOpen) return;
    const observer = Observer.create({
      target: window,
      type: "scroll",
      preventDefault: false,
      onChangeY: () => {
        setToggleVisible(false);
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(() => setToggleVisible(true), 300);
      },
    });
    return () => {
      observer.kill();
      clearTimeout(scrollTimerRef.current);
    };
  }, [menuOpen]);

  // Animate hamburger visibility
  useGSAP(
    () => {
      if (menuOpen || !toggleRef.current) return;
      gsap.to(toggleRef.current, { autoAlpha: toggleVisible ? 1 : 0, duration: 0.2, ease: "power2.out" });
    },
    { dependencies: [toggleVisible, menuOpen] },
  );

  // Animate wordmark visibility — in sync with hamburger; hidden while menu open
  useGSAP(
    () => {
      if (!wordmarkRef.current) return;
      gsap.to(wordmarkRef.current, { autoAlpha: !menuOpen && toggleVisible ? 1 : 0, duration: 0.2, ease: "power2.out" });
    },
    { dependencies: [toggleVisible, menuOpen] },
  );

  // Menu open/close animation
  useGSAP(
    () => {
      if (!menuRef.current) return;
      if (menuOpen) {
        gsap.to(menuRef.current, { autoAlpha: 1, duration: 0.3, ease: "power2.out" });
        // Staggered fade-in for items
        menuRef.current.querySelectorAll("[data-menu-item]").forEach((el, i) => {
          gsap.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3, delay: 0.05 * i, ease: "power2.out" });
        });
      } else {
        gsap.to(menuRef.current, { autoAlpha: 0, duration: 0.2, ease: "power2.in" });
      }
    },
    { dependencies: [menuOpen] },
  );

  const cats = categories.filter((c) => c.slug);
  const underline = (on: boolean) => (on ? "underline underline-offset-4" : "");

  return (
    <div data-transition="nav" className={`fixed font-sans w-full top-0 z-[2000] ${forceDark ? "force-dark" : ""}`}>
      {/* Wordmark — top-left */}
      <a ref={wordmarkRef} href={targets.site} className="absolute top-0 left-0 z-50 h-[50px] flex items-center px-5 font-serif font-black text-foreground text-xl leading-none tracking-tight pointer-events-auto">
        Milo Weiler
      </a>

      {/* Hamburger toggle */}
      <div ref={toggleRef} className={`absolute top-0 right-0 z-50 ${menuOpen ? "force-dark" : ""}`}>
        <NavToggle open={menuOpen} onClick={() => setOpenAt(menuOpen ? null : pathname)} />
      </div>

      {/* Fullscreen menu overlay */}
      <div ref={menuRef} aria-hidden={!menuOpen} className="fixed top-0 left-0 w-full h-dvh force-dark bg-background/90 backdrop-blur-md invisible opacity-0">
        <div className="flex flex-col items-end gap-4 mt-[80px] px-8 py-4">
          {/* Portfolio — main link */}
          <Link data-menu-item="" href={targets.home} className={`text-xl font-normal opacity-0 invisible text-foreground ${underline(pathname === targets.home)}`}>
            {t.navHome}
          </Link>

          {/* Subcategories — always visible, indented */}
          {cats.map((c) => (
            <Link
              key={c.slug}
              data-menu-item=""
              href={`${targets.home}/${c.slug}`}
              className={`text-base pr-2 opacity-0 invisible text-foreground/80 ${pathname.startsWith(`${targets.home}/${c.slug}`) ? "font-bold" : "font-normal"}`}
            >
              {categoryShortLabels?.[c.slug!] || categoryLabels?.[c.slug!] || c.slug}
            </Link>
          ))}

          {/* Privé */}
          <a data-menu-item="" href={targets.prive} className="text-xl font-normal opacity-0 invisible text-foreground">
            {t.navPrive}
          </a>

          {/* Corporate */}
          <a data-menu-item="" href={targets.corporate} className="text-xl font-normal opacity-0 invisible text-foreground">
            {t.navCorporate}
          </a>

          {/* Language switcher */}
          <div data-menu-item="" className="opacity-0 invisible mt-2">
            <LangSwitch className="text-base text-foreground gap-3" />
          </div>

          {/* Theme toggle */}
          <div data-menu-item="" className="opacity-0 invisible">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}
