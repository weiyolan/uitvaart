import { DEFAULT_LOCALE, isLocale, type Locale } from "./i18n";

export type Site = "private" | "corporate" | "artist";

/* Dutch (the default) has no URL prefix: /prive, /artist. English and French
   do: /en/prive, /fr/artist. proxy.ts serves the unprefixed paths from the
   [lang]=nl routes and redirects old /nl/… links. Every link is built here. */
export function langPrefix(lang: Locale): string {
  return lang === DEFAULT_LOCALE ? "" : `/${lang}`;
}

/** The same page in another language: "/en/prive" → "/prive" (nl) → "/fr/prive". */
export function switchLangPath(pathname: string, lang: Locale): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length && isLocale(parts[0])) parts.shift();
  const rest = parts.length ? `/${parts.join("/")}` : "";
  return langPrefix(lang) + rest || "/";
}

export function entryPath(lang: Locale): string {
  return langPrefix(lang) || "/";
}

export function homePath(lang: Locale): string {
  return `${langPrefix(lang)}/prive`;
}

export function corporatePath(lang: Locale): string {
  return `${langPrefix(lang)}/corporate`;
}

/** A case of the corporate site, e.g. /en/corporate/work/mastercard-personalization-pioneers */
export function corporateCasePath(lang: Locale, slug: string): string {
  return `${corporatePath(lang)}/work/${slug}`;
}

/** The artist chapter (old miloweiler.com portfolio): /artist, /en/artist */
export function artistPath(lang: Locale): string {
  return `${langPrefix(lang)}/artist`;
}

/** /artist/come-back */
export function artistProjectPath(lang: Locale, slug: string): string {
  return `${artistPath(lang)}/${slug}`;
}

export function siteHomePath(site: Site, lang: Locale): string {
  return site === "private" ? homePath(lang) : site === "artist" ? artistPath(lang) : corporatePath(lang);
}

export function servicePath(lang: Locale, slug: string): string {
  return `${langPrefix(lang)}/diensten/${slug}`;
}

/* hreflang map for a path builder: nl/en/fr + x-default (nl). */
export function languageAlternates(path: (l: Locale) => string) {
  return { nl: path("nl"), en: path("en"), fr: path("fr"), "x-default": path("nl") };
}
