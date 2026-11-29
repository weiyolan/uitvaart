"use client";

/* Shared runtime of the corporate site: the root element, smooth scroll (Lenis),
   a scroll/resize bus, sounds, toast, light/dark, the menu and a registry of
   cross-section actions (open a case, open the quote builder, …).

   Sections stay independent: they read content from props/useCorp().content,
   subscribe to the bus with useCorpScroll / useCorpResize and register the
   actions they own with useCorpAction. */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import type { CorporateContent, ImgId } from "../content/types";
import { createSound, type Sound, type SoundKey } from "../fx/sound";
import { prefersReducedMotion, store } from "../lib/util";
import { createQuoteBridge, type QuoteBridge } from "./quote-bridge";

/** Actions one section exposes to the others. Owners register them with useCorpAction. */
export type CorpActions = {
  /** Open the quote builder, optionally with a preset (quote-teaser key) or service index. */
  openQuote: (preset?: string, service?: number) => void;
  closeQuote: () => void;
  openCase: (index: number, swap?: boolean) => void;
  closeCase: () => void;
  /** Open the lightbox on photo `image` of case `caseIndex` (registered by overlays/Lightbox, called by the case overlay). */
  openLightbox: (caseIndex: number, image: number) => void;
  /** Open service i and scroll to the services section. */
  serviceGo: (index: number) => void;
  /** Apply a work filter ("all" | "ev" | "br" | "po"). */
  workFilter: (f: string) => void;
  /** Scroll to FAQ group k. */
  faqGo: (k: number) => void;
  /** Toggle (no arg) or set the header contact sheet #csh. Registered by the #csh owner;
      the header's #hct button and [data-contact] buttons call it. */
  contactSheet: (open?: boolean) => void;
  /** The #csh owner reports its open state here so the header can mark #hct (.on, aria-expanded). Registered by Header. */
  contactSheetSync: (open: boolean) => void;
};

type Listener = () => void;
export type Mode = "light" | "dark";

export type Corp = {
  content: CorporateContent;
  /** Case slug to open on load (/corporate/work/[slug]). */
  initialCase?: string;
  root: React.RefObject<HTMLDivElement | null>;
  /** Root element (null before mount). */
  rootEl: () => HTMLDivElement | null;
  /** Toggles a state class on the root (cxon, cxh, cshd, zgrab …). */
  flag: (name: string, on: boolean) => void;
  reducedMotion: boolean;
  /** Smooth scroll to a section id or a y position. */
  scrollTo: (target: string | number, opts?: { duration?: number; immediate?: boolean }) => void;
  /** Lenis instance (null with reduced motion / before mount). */
  lenis: () => Lenis | null;
  /** Re-measure the page after layout changes (Lenis resize). */
  resize: () => void;
  onScroll: (fn: Listener) => () => void;
  onResize: (fn: Listener) => () => void;
  /** Runs every scroll subscriber once (after layout changes). */
  update: () => void;
  sound: (k: SoundKey, p?: number) => void;
  toast: (msg: string) => void;
  toastState: { msg: string; on: boolean };
  mode: Mode;
  toggleMode: () => void;
  menuOpen: boolean;
  setMenu: (open: boolean) => void;
  /** Preloader finished: "go" = page visible, "zon" = scroll effects armed (≈1.5s later). */
  phase: "load" | "go" | "zon";
  start: () => void;
  act: { [K in keyof CorpActions]: (...a: Parameters<CorpActions[K]>) => void };
  register: <K extends keyof CorpActions>(k: K, fn: CorpActions[K]) => () => void;
  /** Quote builder state shared with the page (see quote-bridge.ts). */
  quote: QuoteBridge;
  /** Mouse position (client px), updated on mousemove. */
  mouse: React.RefObject<{ x: number; y: number }>;
  img: {
    src: (id: ImgId | undefined, w?: number) => string;
    /** "1920 × 1280 PX · 366 DPI|LUMIX DC-S5 · 26MM · F/5.6 · 1/250 · ISO 4000" — cursor/OSD caption. */
    meta: (id: ImgId | undefined) => string;
    /** height / width */
    orient: (id: ImgId | undefined) => number;
  };
};

const Ctx = createContext<Corp | null>(null);

export function useCorp(): Corp {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCorp outside <CorpProvider>");
  return c;
}

/** Subscribe to the scroll bus (Lenis scroll, or window scroll without Lenis). */
export function useCorpScroll(fn: Listener, deps: React.DependencyList = []) {
  const { onScroll } = useCorp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onScroll(fn), [onScroll, ...deps]);
}
export function useCorpResize(fn: Listener, deps: React.DependencyList = []) {
  const { onResize } = useCorp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onResize(fn), [onResize, ...deps]);
}
/** Register an action this component owns (latest closure wins). */
export function useCorpAction<K extends keyof CorpActions>(k: K, fn: CorpActions[K]) {
  const { register } = useCorp();
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  useEffect(() => register(k, ((...a: never[]) => (ref.current as (...x: never[]) => void)(...a)) as CorpActions[K]), [k, register]);
}

export function CorpProvider({ content, initialCase, children }: { content: CorporateContent; initialCase?: string; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollL = useRef(new Set<Listener>());
  const resizeL = useRef(new Set<Listener>());
  const actions = useRef<Partial<CorpActions>>({});
  const soundRef = useRef<Sound | null>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const [quote] = useState(createQuoteBridge);
  const [reducedMotion, setRM] = useState(false);
  const [mode, setMode] = useState<Mode>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [phase, setPhase] = useState<Corp["phase"]>("load");
  const [toastState, setToast] = useState({ msg: "", on: false });
  const toastT = useRef<ReturnType<typeof setTimeout>>(undefined);

  const update = useCallback(() => scrollL.current.forEach((f) => f()), []);

  // Stored light/dark before paint (first loads: the [lang] layout script sets it already).
  useLayoutEffect(() => {
    mouse.current = { x: innerWidth / 2, y: innerHeight / 2 };
    // Client-only facts, read once after hydration (the server renders the light default).
    /* eslint-disable react-hooks/set-state-in-effect */
    setRM(prefersReducedMotion());
    const m = store.get("mw6-mode");
    if (m === "dark" || m === "light") setMode(m);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Smooth scroll + scroll/resize bus.
  useEffect(() => {
    const rm = prefersReducedMotion();
    let raf = 0;
    let idle = 0;
    let running = false;
    const wakeEvents = ["wheel", "keydown", "touchstart", "pointerdown", "scroll"] as const;
    let wake: (() => void) | null = null;
    if (!rm) {
      const L = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
      lenisRef.current = L;
      const tick = (t: number) => {
        L.raf(t);
        if (L.isScrolling) idle = 0;
        else idle++;
        if (idle < 45) raf = requestAnimationFrame(tick);
        else running = false;
      };
      wake = () => {
        idle = 0;
        if (!running) {
          running = true;
          raf = requestAnimationFrame(tick);
        }
      };
      wakeEvents.forEach((e) => addEventListener(e, wake!, { passive: true }));
      L.on("scroll", update);
      wake();
    }
    const onWinScroll = () => {
      if (!lenisRef.current) update();
    };
    const onWinResize = () => {
      resizeL.current.forEach((f) => f());
      update();
    };
    const onMove = (e: MouseEvent) => {
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;
    };
    addEventListener("scroll", onWinScroll, { passive: true });
    addEventListener("resize", onWinResize);
    addEventListener("mousemove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      if (wake) wakeEvents.forEach((e) => removeEventListener(e, wake!));
      removeEventListener("scroll", onWinScroll);
      removeEventListener("resize", onWinResize);
      removeEventListener("mousemove", onMove);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, [update]);

  // Sounds: the AudioContext starts on the first gesture.
  useEffect(() => {
    const s = createSound();
    soundRef.current = s;
    const ev = ["pointerdown", "keydown", "touchstart"] as const;
    ev.forEach((e) => addEventListener(e, s.unlock, { capture: true, passive: true }));
    return () => {
      ev.forEach((e) => removeEventListener(e, s.unlock, { capture: true }));
      s.dispose();
      soundRef.current = null;
    };
  }, []);

  // Light/dark on the root + browser chrome colour.
  useEffect(() => {
    const el = root.current;
    if (el) el.dataset.mode = mode;
    const tc = document.querySelector<HTMLMetaElement>("meta[name=theme-color]");
    if (tc) tc.content = mode === "dark" ? "#0A1A42" : "#FCF9EE";
  }, [mode]);

  // Menu open ⇒ root .mo
  useEffect(() => {
    root.current?.classList.toggle("mo", menuOpen);
  }, [menuOpen]);

  useEffect(() => () => clearTimeout(toastT.current), []);

  // Functions: stable for the lifetime of the content (sections use them in effect deps).
  type Api = Omit<Corp, "reducedMotion" | "toastState" | "mode" | "menuOpen" | "phase">;
  // Content changes remount the provider (CorporateSite is keyed by content), so the api is created once.
  const [api] = useState<Api>(() => {
    const { images, camera } = content;
    const sound = (k: SoundKey, p?: number) => soundRef.current?.play(k, p);
    const act = new Proxy({} as Corp["act"], {
      get:
        (_t, k: string) =>
        (...a: unknown[]) =>
          (actions.current[k as keyof CorpActions] as ((...x: unknown[]) => void) | undefined)?.(...a),
    });
    return {
      content,
      initialCase,
      root,
      rootEl: () => root.current,
      flag: (name, on) => root.current?.classList.toggle(name, on),
      scrollTo: (t, opts) => {
        const y =
          typeof t === "number"
            ? t
            : (() => {
                const el = document.getElementById(t);
                return el ? scrollY + el.getBoundingClientRect().top : 0;
              })();
        const L = lenisRef.current;
        if (L) L.scrollTo(y, { duration: opts?.duration ?? 1.6, immediate: opts?.immediate });
        else scrollTo({ top: y, behavior: opts?.immediate ? "instant" : "smooth" });
      },
      lenis: () => lenisRef.current,
      resize: () => lenisRef.current?.resize(),
      onScroll: (fn) => {
        scrollL.current.add(fn);
        return () => void scrollL.current.delete(fn);
      },
      onResize: (fn) => {
        resizeL.current.add(fn);
        return () => void resizeL.current.delete(fn);
      },
      update,
      sound,
      toast: (msg) => {
        setToast({ msg, on: true });
        clearTimeout(toastT.current);
        toastT.current = setTimeout(() => setToast((s) => ({ ...s, on: false })), 2600);
      },
      toggleMode: () =>
        setMode((m) => {
          const n = m === "dark" ? "light" : "dark";
          store.set("mw6-mode", n);
          setTimeout(() => lenisRef.current?.resize(), 100);
          return n;
        }),
      setMenu: (o) =>
        setMenuOpen((cur) => {
          if (o !== cur) sound(o ? "open" : "close");
          return o;
        }),
      start: () => {
        root.current?.classList.add("go");
        setPhase("go");
        update();
        // Reduced motion: no preloader, effects armed at once (as the design does).
        setTimeout(() => {
          root.current?.classList.add("zon");
          setPhase("zon");
          update();
        }, prefersReducedMotion() ? 0 : 1550);
      },
      act,
      register: (k, fn) => {
        actions.current[k] = fn;
        return () => {
          if (actions.current[k] === fn) delete actions.current[k];
        };
      },
      mouse,
      quote,
      img: {
        src: (id, w = 1800) => {
          const p = id ? images[id] : undefined;
          if (!p?.url) return "";
          return p.url.includes("cdn.sanity.io") ? `${p.url}?w=${w}&fit=max&auto=format&q=82` : p.url;
        },
        meta: (id) => {
          if (!id) return "";
          const m = camera[id];
          if (m) return `${m.w} × ${m.h} PX · ${m.dpi} DPI|LUMIX ${m.cam} · ${m.fl.toUpperCase()} · ${m.ap.toUpperCase()} · ${m.ss} · ISO ${m.iso}`;
          const p = images[id];
          return p?.w && p.h ? `${p.w} × ${p.h} PX · WEB PREVIEW|CAMERA DATA TO ADD` : "";
        },
        orient: (id) => {
          const m = id ? camera[id] : undefined;
          if (m) return m.h / m.w;
          const p = id ? images[id] : undefined;
          return p?.w && p.h ? p.h / p.w : 2 / 3;
        },
      },
    };
  });

  const value = useMemo<Corp>(
    () => ({ ...api, reducedMotion, toastState, mode, menuOpen, phase }),
    [api, reducedMotion, toastState, mode, menuOpen, phase],
  );

  return (
    <Ctx.Provider value={value}>
      <div ref={root} className="corp" data-mode={mode} suppressHydrationWarning>
        {children}
      </div>
    </Ctx.Provider>
  );
}
