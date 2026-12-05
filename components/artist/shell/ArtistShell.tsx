"use client";
/* The old _app.js: app context → skip link → Lenis → nav → page → cursor.
   No footer: the only contact point is the Contact window in the navigation (./Contact). */
import { ArtistAppProvider, useAppContext, type BusinessInfo } from "../context/ArtistApp";
import type { Locale } from "@/lib/i18n";
import ArtistLenis from "./ArtistLenis";
import Navigation from "./Navigation";
import NavigationMobile from "./NavigationMobile";
import SkipLink from "./SkipLink";
import Cursor from "../Cursor";

export function ArtistShell({ locale, businessInfo, children }: { locale: Locale; businessInfo: BusinessInfo; children: React.ReactNode }) {
  return (
    <ArtistAppProvider locale={locale} businessInfo={businessInfo}>
      <SkipLink />
      <ArtistLenis>
        <NavRenderer />
        {children}
      </ArtistLenis>
      <Cursor />
    </ArtistAppProvider>
  );
}

function NavRenderer() {
  const { isMobile } = useAppContext();
  return isMobile ? <NavigationMobile /> : <Navigation />;
}
