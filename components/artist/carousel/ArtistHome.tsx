"use client";
/* Port of the old src/pages/index.js (minus Head/SEO/getStaticProps): visually hidden h1 + gallery nav
   (crawlers / screen readers), and the full-screen CardCarousel. */
import { useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLenis } from "lenis/react";
import type { ARTIST_HOME_QUERY_RESULT } from "@/sanity/types";
import { useAppContext } from "../context/ArtistApp";
import type { ArtistImage } from "../SanityImage";
import CardCarousel, { type CarouselCategory } from "./CardCarousel";

export type HomeCategory = NonNullable<ARTIST_HOME_QUERY_RESULT>["categories"][number];

// Replaces next/dynamic(ssr: false): render the carousel on the client only.
const subscribe = () => () => {};
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

export function ArtistHome({ categories }: { categories: HomeCategory[] }) {
  const { locale, href, t } = useAppContext();
  const mounted = useMounted();

  // The homepage is a fixed single screen: the CardCarousel drives its own
  // wheel/touch navigation, so stop the global Lenis here (and re-enable it on
  // navigate-away) to remove the native scrollbar and avoid a wheel-handler conflict.
  const lenis = useLenis();
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  const localized = useMemo<CarouselCategory[]>(() => {
    const pick = (o?: { en?: string | null; fr?: string | null; nl?: string | null } | null) => o?.[locale] || o?.en || "";
    return categories.flatMap((c) => {
      const image = c.cover?.image;
      if (!image?.asset || !c.slug) return [];
      // Color fallback: custom bgColor (as-is) → latest project palette → #1a1a1a
      const paletteBg = image.asset.metadata?.palette?.darkMuted?.background;
      return [
        {
          slug: c.slug,
          label: pick(c.name) || c.slug,
          description: pick(c.description),
          image: image as ArtistImage,
          alt: pick(c.cover?.alt),
          projectCount: c.count ?? 0,
          year: c.latestDate ? c.latestDate.slice(0, 4) : "",
          href: `/${c.slug}`,
          bgColor: c.bgColor || paletteBg || "#1a1a1a",
          customBgColor: !!c.bgColor,
        },
      ];
    });
  }, [categories, locale]);

  return (
    <main className="w-full bg-background text-foreground force-dark">
      {/* The card carousel renders client-side only, so crawlers would otherwise see no heading and no
          links into the galleries. Visually hidden, but real text and links for search engines and screen readers. */}
      <h1 className="sr-only">{t.homeTitle}</h1>
      <nav className="sr-only" aria-label={t.homeGalleries}>
        <ul>
          {localized.map((cat) => (
            <li key={cat.slug}>
              <Link href={href(cat.href)}>{cat.label}</Link>
              {cat.description ? <p>{cat.description}</p> : null}
            </li>
          ))}
        </ul>
      </nav>
      <div className="h-screen overflow-hidden">{mounted && localized.length > 0 ? <CardCarousel categories={localized} /> : null}</div>
    </main>
  );
}
