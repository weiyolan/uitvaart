import type { Locale } from "./i18n";

export type Site = "private" | "corporate" | "artist";

export function entryPath(lang: Locale): string {
  return `/${lang}`;
}

export function homePath(lang: Locale): string {
  return `/${lang}/prive`;
}

export function corporatePath(lang: Locale): string {
  return `/${lang}/corporate`;
}

/** A case of the corporate site, e.g. /en/corporate/work/mastercard-personalization-pioneers */
export function corporateCasePath(lang: Locale, slug: string): string {
  return `${corporatePath(lang)}/work/${slug}`;
}

/** The artist chapter (old miloweiler.com portfolio): /nl/artist */
export function artistPath(lang: Locale): string {
  return `/${lang}/artist`;
}

/** /nl/artist/come-back */
export function artistProjectPath(lang: Locale, slug: string): string {
  return `${artistPath(lang)}/${slug}`;
}

export function siteHomePath(site: Site, lang: Locale): string {
  return site === "private" ? homePath(lang) : site === "artist" ? artistPath(lang) : corporatePath(lang);
}

export function servicePath(lang: Locale, slug: string): string {
  return `/${lang}/diensten/${slug}`;
}

/* hreflang map for a path builder: nl/en/fr + x-default (nl). */
export function languageAlternates(path: (l: Locale) => string) {
  return { nl: path("nl"), en: path("en"), fr: path("fr"), "x-default": path("nl") };
}
