"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SITE_BG } from "@/lib/entry-content";
import type { Site } from "@/lib/routes";

type Phase = "in" | "out";
type Curtain = { go: (href: string, site: Site) => void; arrived: (site: Site) => void };

const CurtainContext = createContext<Curtain | null>(null);

const FADE_IN = 260;
const FADE_OUT = 520;
const GIVE_UP = 4000;

function isDark(site: Site) {
  try {
    if (site === "private") return localStorage.getItem("mw-theme") === "nacht";
    if (site === "artist") {
      const m = localStorage.getItem("mw-artist-mode");
      return m ? m === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return localStorage.getItem("mw6-mode") === "dark";
  } catch {
    return false;
  }
}

/* A full-screen colour layer that survives client navigation: the switcher
   raises it in the colour of the chosen site, the site lowers it once its
   layout has mounted (<SiteArrived />). Lives in the shared [lang] layout and
   is styled inline because no site stylesheet is guaranteed to be loaded. */
export function TransitionCurtain({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<{ color: string; phase: Phase } | null>(null);
  const giveUp = useRef<number | undefined>(undefined);

  const lower = useCallback(() => {
    window.clearTimeout(giveUp.current);
    setState((s) => (s ? { ...s, phase: "out" } : s));
  }, []);

  const go = useCallback(
    (href: string, site: Site) => {
      const color = SITE_BG[site][isDark(site) ? "dark" : "light"];
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setState({ color, phase: "in" });
      window.setTimeout(() => router.push(href), reduce ? 0 : FADE_IN);
      giveUp.current = window.setTimeout(lower, GIVE_UP);
    },
    [router, lower],
  );

  const arrived = useCallback(
    (site: Site) => {
      document.cookie = `mw-site=${site}; path=/; max-age=31536000; samesite=lax`;
      // Let the first frame of the new page paint under the curtain.
      requestAnimationFrame(() => requestAnimationFrame(lower));
    },
    [lower],
  );

  const value = useMemo(() => ({ go, arrived }), [go, arrived]);

  return (
    <CurtainContext.Provider value={value}>
      {children}
      {state && (
        <div
          aria-hidden="true"
          onTransitionEnd={() => state.phase === "out" && setState(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2147483000,
            background: state.color,
            pointerEvents: state.phase === "in" ? "all" : "none",
            opacity: state.phase === "in" ? 1 : 0,
            transition: `opacity ${state.phase === "in" ? FADE_IN : FADE_OUT}ms cubic-bezier(.16,1,.3,1)`,
            animation: state.phase === "in" ? `mw-curtain-in ${FADE_IN}ms cubic-bezier(.16,1,.3,1)` : undefined,
          }}
        >
          <style>{"@keyframes mw-curtain-in{from{opacity:0}to{opacity:1}}"}</style>
        </div>
      )}
    </CurtainContext.Provider>
  );
}

export function useCurtain() {
  return useContext(CurtainContext);
}

/* Mounted by each site's layout: lowers the curtain and remembers the choice. */
export function SiteArrived({ site }: { site: Site }) {
  const curtain = useCurtain();
  useEffect(() => {
    curtain?.arrived(site);
  }, [curtain, site]);
  return null;
}
