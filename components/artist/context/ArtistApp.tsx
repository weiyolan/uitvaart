"use client";
/* Port of the old miloweiler.com AppWrapper (src/utils/appContext.js) + a small
   `next/router` shim, so the copied components keep their old API:
     const { locale, isMobile, businessInfo, … } = useAppContext();
     const router = useRouter(); router.push("/come-back")
   Old paths are locale-less and relative to the portfolio root; `href()` maps
   them to /artist/… (en/fr: /<lang>/artist/…) via artistPath. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, usePathname, useRouter as useNextRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import type { ARTIST_SHELL_QUERY_RESULT } from "@/sanity/types";
import { artistPath } from "@/lib/routes";
import { artistStrings, type ArtistStrings } from "@/lib/ui-strings/artist";

export type LocaleObj = { en?: string | null; fr?: string | null; nl?: string | null };
/* Bedrijfsgegevens + contact labels (ARTIST_SHELL_QUERY) for the contact window. */
export type BusinessInfo = Partial<NonNullable<ARTIST_SHELL_QUERY_RESULT>>;

type Ctx = {
  width?: number;
  height?: number;
  mobileHeight?: number;
  locale: Locale;
  isMobile: boolean;
  scrolled: React.MutableRefObject<number>;
  keepScroll: React.MutableRefObject<number>;
  businessInfo: BusinessInfo;
  t: ArtistStrings;
  /** "/come-back" → "/artist/come-back" (en: "/en/artist/come-back"); "/?p=x" → "/artist?p=x" */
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
  businessInfo,
  children,
}: {
  locale: Locale;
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
    const base = artistPath(locale);
    return {
      width,
      height,
      mobileHeight,
      locale,
      isMobile: (width ?? 1024) < 648,
      scrolled,
      keepScroll,
      businessInfo,
      t: artistStrings(locale),
      href: (p: string) => (p === "/" || p === "" ? base : p.startsWith("/?") ? `${base}${p.slice(1)}` : p.startsWith("/") ? `${base}${p}` : p),
    };
  }, [width, height, mobileHeight, locale, businessInfo]);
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
  const params = useParams<{ lang: Locale; slug?: string }>();
  const path = usePathname();
  const { href } = useAppContext();
  const query = useMemo(() => ({ slug: params.slug }), [params.slug]);
  const push = useCallback((p: string, _as?: unknown, opts?: { scroll?: boolean }) => next.push(href(p), { scroll: opts?.scroll ?? true }), [next, href]);
  const replace = useCallback((p: string, _as?: unknown, opts?: { scroll?: boolean }) => next.replace(href(p), { scroll: opts?.scroll ?? true }), [next, href]);
  const base = artistPath(params.lang);
  const asPath = path.startsWith(base) ? path.slice(base.length) || "/" : path;
  const pathname = params.slug ? "/[slug]" : "/";
  return { locale: params.lang, query, asPath, pathname, push, replace, back: next.back, prefetch: next.prefetch };
}
