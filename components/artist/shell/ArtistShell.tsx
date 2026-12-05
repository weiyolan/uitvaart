"use client";
/* STUB — replaced by the port: Lenis, nav, cursor, footer, theme. */
import { ArtistAppProvider, type ArtistCategoryNav, type BusinessInfo } from "../context/ArtistApp";
import type { Locale } from "@/lib/i18n";

export function ArtistShell({ locale, categories, businessInfo, children }: { locale: Locale; categories: ArtistCategoryNav[]; businessInfo: BusinessInfo; children: React.ReactNode }) {
  return (
    <ArtistAppProvider locale={locale} categories={categories} businessInfo={businessInfo}>
      {children}
    </ArtistAppProvider>
  );
}
