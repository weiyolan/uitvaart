"use client";
/* The old _app.js: app context → skip link → Lenis → nav → page → cursor.
   The footer is NOT rendered here: like in the old site every page renders its own <Footer/> (./Footer). */
import { useEffect } from "react";
import { ArtistAppProvider, useAppContext, type ArtistCategoryNav, type BusinessInfo } from "../context/ArtistApp";
import type { Locale } from "@/lib/i18n";
import ArtistLenis from "./ArtistLenis";
import Navigation from "./Navigation";
import NavigationMobile from "./NavigationMobile";
import SkipLink from "./SkipLink";
import Cursor from "../Cursor";
import { MODE_KEY } from "./ThemeToggle";

export function ArtistShell({ locale, categories, businessInfo, children }: { locale: Locale; categories: ArtistCategoryNav[]; businessInfo: BusinessInfo; children: React.ReactNode }) {
  return (
    <ArtistAppProvider locale={locale} categories={categories} businessInfo={businessInfo}>
      <ThemeInit />
      <SkipLink />
      <ArtistLenis>
        <NavRenderer />
        {children}
      </ArtistLenis>
      <Cursor />
    </ArtistAppProvider>
  );
}

// Stored mode (else the OS preference) on the .artist element. The inline script in the locale layout already
// did this before paint on a full load; this covers client-side navigation into the chapter.
function ThemeInit() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".artist");
    if (!root) return;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(MODE_KEY);
    } catch {}
    const dark = stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.mode = dark ? "dark" : "light";
  }, []);
  return null;
}

function NavRenderer() {
  const { isMobile } = useAppContext();
  return isMobile ? <NavigationMobile /> : <Navigation />;
}
