"use client";
/* Port of the old miloweiler.com AppWrapper (src/utils/appContext.js) + a small
   `next/router` shim, so the copied components keep their old API:
     const { locale, isMobile, categoryLabels, businessInfo, … } = useAppContext();
     const router = useRouter(); router.push("/set-photography/come-back")
   Old paths are locale-less and relative to the portfolio root; `href()` maps
   them to /<lang>/artist/… . */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, usePathname, useRouter as useNextRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { artistPath } from "@/lib/routes";
import { artistStrings, type ArtistStrings } from "@/lib/ui-strings/artist";

export type LocaleObj = { en?: string | null; fr?: string | null; nl?: string | null };
export type BusinessInfo = {
  email?: string | null;
  phone?: string | null;
  phoneDisplay?: string | null;
  vat?: string | null;
  address?: string | null;
  socialInstagram?: string | null;
  googleReviewUrl?: string | null;
};
export type ArtistCategoryNav = { key: string | null; slug: string | null; name: LocaleObj; shortName: LocaleObj; description: LocaleObj };

type Ctx = {
  width?: number;
  height?: number;
  mobileHeight?: number;
  locale: Locale;
  isMobile: boolean;
  scrolled: React.MutableRefObject<number>;
  keepScroll: React.MutableRefObject<number>;
  /** slug → label, like the old buildCategoryLabels() */
  categoryLabels: Record<string, string>;
  categoryShortLabels: Record<string, string>;
  categoryDescriptions: Record<string, string>;
  categories: ArtistCategoryNav[];
  businessInfo: BusinessInfo;
  t: ArtistStrings;
  /** "/set-photography" → "/nl/artist/set-photography" */
  href: (oldPath: string) => string;
};

const AppContext = createContext<Ctx | null>(null);

function useWindowSize() {
  const [s, set] = useState<{ width?: number; height?: number; mobileHeight?: number }>({});
  useEffect(() => {
    let id: number | undefined;
    const handle = () =>
      set((prev) =>
        prev.height && prev.height > window.innerHeight
          ? { width: window.innerWidth, height: window.innerHeight, mobileHeight: prev.height }
          : { width: window.innerWidth, height: window.innerHeight, mobileHeight: window.innerHeight },
      );
    const debounced = () => {
      clearTimeout(id);
      id = window.setTimeout(handle, 200);
    };
    addEventListener("resize", debounced);
    handle();
    return () => {
      clearTimeout(id);
      removeEventListener("resize", debounced);
    };
  }, []);
  return s;
}

export function ArtistAppProvider({
  locale,
  categories,
  businessInfo,
  children,
}: {
  locale: Locale;
  categories: ArtistCategoryNav[];
  businessInfo: BusinessInfo;
  children: ReactNode;
}) {
  const { width, height, mobileHeight } = useWindowSize();
  const scrolled = useRef(0);
  const keepScroll = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const d = document.documentElement;
      scrolled.current = d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  const value = useMemo<Ctx>(() => {
    const pick = (o: LocaleObj) => o?.[locale] ?? o?.en ?? o?.nl ?? "";
    const map = (f: (c: ArtistCategoryNav) => LocaleObj) => Object.fromEntries(categories.map((c) => [c.slug ?? "", pick(f(c))]));
    const base = artistPath(locale);
    return {
      width,
      height,
      mobileHeight,
      locale,
      isMobile: (width ?? 1024) < 648,
      scrolled,
      keepScroll,
      categoryLabels: map((c) => c.name),
      categoryShortLabels: map((c) => c.shortName),
      categoryDescriptions: map((c) => c.description),
      categories,
      businessInfo,
      t: artistStrings(locale),
      href: (p: string) => (p === "/" || p === "" ? base : p.startsWith("/") ? `${base}${p}` : p),
    };
  }, [width, height, mobileHeight, locale, categories, businessInfo]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): Ctx {
  const c = useContext(AppContext);
  if (!c) throw new Error("useAppContext outside <ArtistAppProvider>");
  return c;
}

/** Minimal `next/router` shim for the copied components (Pages Router → App Router). */
export function useRouter() {
  const next = useNextRouter();
  const params = useParams<{ lang: Locale; category?: string; slug?: string }>();
  const path = usePathname();
  const { href } = useAppContext();
  const query = useMemo(() => ({ category: params.category, slug: params.slug }), [params.category, params.slug]);
  const push = useCallback((p: string, _as?: unknown, opts?: { scroll?: boolean }) => next.push(href(p), { scroll: opts?.scroll ?? true }), [next, href]);
  const replace = useCallback((p: string, _as?: unknown, opts?: { scroll?: boolean }) => next.replace(href(p), { scroll: opts?.scroll ?? true }), [next, href]);
  const base = artistPath(params.lang);
  const asPath = path.startsWith(base) ? path.slice(base.length) || "/" : path;
  const pathname = params.slug ? "/[category]/[slug]" : params.category ? "/[category]" : "/";
  return { locale: params.lang, query, asPath, pathname, push, replace, back: next.back, prefetch: next.prefetch };
}
