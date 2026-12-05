"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LangSwitch } from "@/components/shared/LangSwitch";
import { useCurtain } from "./TransitionCurtain";
import type { EntrySideText } from "@/lib/entry-content";
import type { Locale } from "@/lib/i18n";
import type { Site } from "@/lib/routes";

export type SwitcherSide = EntrySideText & {
  site: Site;
  href: string;
  image: { src: string; alt: string; position?: string; blur?: string };
};

const EXPAND = 640;

function Arrow() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M1 7h12M8 2l5 5-5 5" />
    </svg>
  );
}

/* Full-screen choice between the websites (Privé · Artist · Corporate), split
   by parallel diagonals. Hover/focus widens a panel and zooms its photo; a
   click grows that panel over the screen, then the transition curtain carries
   over to the chosen site. Every panel is a real link, so middle-click, no-JS
   and crawlers just work. */
export function Switcher({
  lang,
  heading,
  centerWord,
  lastVisitedLabel,
  sides,
}: {
  lang: Locale;
  heading: string;
  centerWord: string;
  lastVisitedLabel: string;
  sides: SwitcherSide[];
}) {
  const router = useRouter();
  const curtain = useCurtain();
  const [hot, setHot] = useState<Site | null>(null);
  const [going, setGoing] = useState<Site | null>(null);
  const [last, setLast] = useState<Site | null>(null);

  useEffect(() => {
    const m = document.cookie.match(/(?:^|; )mw-site=(private|artist|corporate)/);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (m) setLast(m[1] as Site);
    // Coming back through the browser's page cache: undo a finished transition.
    const reset = (e: PageTransitionEvent) => e.persisted && setGoing(null);
    addEventListener("pageshow", reset);
    return () => removeEventListener("pageshow", reset);
  }, []);

  const choose = (e: React.MouseEvent<HTMLAnchorElement>, side: SwitcherSide) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || going) return;
    e.preventDefault();
    setGoing(side.site);
    setHot(side.site);
    router.prefetch(side.href);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      if (curtain) curtain.go(side.href, side.site);
      else router.push(side.href);
    }, reduce ? 0 : EXPAND);
  };

  return (
    <div className="swx" data-hot={hot ?? undefined} data-go={going ?? undefined} onMouseLeave={() => !going && setHot(null)}>
      <h1 className="sw-sr">{heading}</h1>
      {sides.map((side) => (
        <a
          key={side.site}
          className={`sw-p sw-${side.site}`}
          href={side.href}
          onMouseEnter={() => {
            if (going) return;
            setHot(side.site);
            router.prefetch(side.href);
          }}
          onFocus={() => !going && setHot(side.site)}
          onBlur={() => !going && setHot(null)}
          onClick={(e) => choose(e, side)}
        >
          <span className="sw-img">
            <Image
              src={side.image.src}
              alt={side.image.alt}
              fill
              priority
              sizes="100vw"
              style={{ objectPosition: side.image.position ?? "50% 50%" }}
              placeholder={side.image.blur ? "blur" : "empty"}
              blurDataURL={side.image.blur}
            />
          </span>
          <span className="sw-shade" aria-hidden="true" />
          <span className="sw-txt">
            <span className="sw-over">{side.overline}</span>
            <span className="sw-title">{side.title}</span>
            <span className="sw-line">{side.line}</span>
            <span className="sw-cta">
              {side.cta}
              <Arrow />
            </span>
          </span>
          {last === side.site && <span className={`sw-last sw-last-${side.site}`}>{lastVisitedLabel}</span>}
        </a>
      ))}
      {sides.slice(1).map((side, i) => (
        <span key={side.site} aria-hidden="true">
          <span className={`sw-rule sw-rule-${i + 1}`} />
          <span className={`sw-or sw-or-${i + 1}`}>{centerWord}</span>
        </span>
      ))}
      <header className="sw-top">
        <span className="sw-mark">Milo Weiler</span>
        <LangSwitch lang={lang} />
      </header>
    </div>
  );
}
