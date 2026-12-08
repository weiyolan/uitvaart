"use client";
/* Port of the old src/pages/index.js (minus Head/SEO/getStaticProps): visually hidden h1 + project nav
   (crawlers / screen readers), and the full-screen CardCarousel. */
import { Suspense, useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLenis } from "lenis/react";
import type { ARTIST_HOME_QUERY_RESULT } from "@/sanity/types";
import { useAppContext } from "../context/ArtistApp";
import type { ArtistImage } from "../SanityImage";
import CardCarousel, { type CarouselItem } from "./CardCarousel";
import { trailPhotos } from "./PhotoTrail";
import { plainExcerpt } from "@/lib/artist/excerpt";
import { cancelFlight } from "../lib/pageTransition";

export type HomeProject = NonNullable<ARTIST_HOME_QUERY_RESULT>["projects"][number];
export type HomePortrait = NonNullable<ARTIST_HOME_QUERY_RESULT>["portrait"];

// Replaces next/dynamic(ssr: false): render the carousel on the client only.
const subscribe = () => () => {};
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

export function ArtistHome({ projects, portrait }: { projects: HomeProject[]; portrait?: HomePortrait | null }) {
  const { locale, href, t } = useAppContext();
  const mounted = useMounted();

  // The homepage is a fixed single screen: the CardCarousel drives its own
  // wheel/touch navigation, so stop the global Lenis here (and re-enable it on
  // navigate-away) to remove the native scrollbar and avoid a wheel-handler conflict.
  const lenis = useLenis();
  // Back on the carousel: never keep a picture that was flying to a project page.
  useEffect(() => cancelFlight(), []);
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  const localized = useMemo<CarouselItem[]>(() => {
    const pick = (o?: { en?: string | null; fr?: string | null; nl?: string | null } | null) => o?.[locale] || o?.en || "";
    return projects.flatMap((p) => {
      const image = p.cover?.image;
      if (!image?.asset || !p.slug) return [];
      return [
        {
          slug: p.slug,
          label: p.title || p.slug,
          kicker: p.subTitle ?? "",
          description: plainExcerpt(pick(p.description), 220),
          image: image as ArtistImage,
          alt: pick(p.cover?.alt),
          count: p.count ?? 0,
          year: p.date ? p.date.slice(0, 4) : "",
          href: `/${p.slug}`,
          // Background: the cover's palette (darkened in the carousel) → #1a1a1a
          bgColor: image.asset.metadata?.palette?.darkMuted?.background || "#1a1a1a",
          trail: trailPhotos(p.trail),
        },
      ];
    });
  }, [projects, locale]);

  return (
    <main className="w-full bg-background text-foreground force-dark">
      {/* The card carousel renders client-side only, so crawlers would otherwise see no heading and no
          links into the projects. Visually hidden, but real text and links for search engines and screen readers. */}
      <h1 className="sr-only">{t.homeTitle}</h1>
      <nav className="sr-only" aria-label={t.homeGalleries}>
        <ul>
          {localized.map((it) => (
            <li key={it.slug}>
              <Link href={href(it.href)}>{it.label}</Link>
              {it.description ? <p>{it.description}</p> : null}
            </li>
          ))}
        </ul>
      </nav>
      <div className="h-screen overflow-hidden">{mounted && localized.length > 0 ? (
          // useSearchParams inside → Suspense boundary (prerendered page).
          <Suspense fallback={null}>
            <CardCarousel items={localized} portrait={portrait ?? null} />
          </Suspense>
        ) : null}</div>
    </main>
  );
}
