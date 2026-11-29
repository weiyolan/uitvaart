"use client";
/* eslint-disable @next/next/no-img-element */
/* #services — the four services (hover shows the photo, click opens the text) and
   the zoom frame #zf: while scrolling from the hero into this section, the hero
   photo flies from its place in the hero into the services frame (.mv, --zp),
   cross-fading to the active service's photo (.z1). The same scroll drives .zm /
   --zp on #hero and keeps the frame and the list aligned (sticky-like transform). */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCorp, useCorpAction, useCorpResize, useCorpScroll } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import { Arrow } from "../ui/Arrow";
import { clamp, eio, isMob, pad } from "../lib/util";
import { scrambleText } from "../lib/text";
import { useOffView } from "./Hero";

const T = {
  num: "(01)",
  label: " Services, up close",
  quote: "Start a quote for this ",
};

/* Active (shown) service, shared with the zoom frame rendered before <main>. */
const active = (() => {
  let a = 0;
  const subs = new Set<() => void>();
  return {
    get: () => a,
    set: (v: number) => {
      if (v === a) return;
      a = v;
      subs.forEach((f) => f());
    },
    subscribe: (f: () => void) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
  };
})();

/** #zf — the photo that flies from the hero into the services frame. */
export function ServicesZoomFrame() {
  const { content, img } = useCorp();
  const a = useSyncExternalStore(active.subscribe, active.get, () => 0);
  return (
    <div id="zf" aria-hidden="true">
      <img className="z0" src={img.src(content.hero.img) || undefined} alt="" />
      <img className="z1" src={img.src(content.services[a]?.img) || undefined} alt="" />
    </div>
  );
}

/** Frame of the hero photo, relative to the hero (px). */
type Frame = { l: number; t: number; w: number; h: number };

export function Services() {
  const { content, img, act, resize, scrollTo, rootEl } = useCorp();
  const list = content.services;
  const n = list.length;
  const svx = useRef<HTMLElement>(null);
  const inn = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLElement>(null);
  const capT = useRef<HTMLSpanElement>(null);
  // Shown (hovered) service + the one shown before it; open service (-1 = none).
  const [shown, setShown] = useState({ a: 0, prev: -1 });
  const [open, setOpen] = useState(0);
  const shownRef = useRef(0);
  const openRef = useRef(0);
  const lastOpen = useRef(0);
  const SVR = useRef<Frame | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  };
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  // Mobile starts with every service closed.
  useLayoutEffect(() => {
    active.set(0);
    if (isMob()) {
      openRef.current = -1;
      setOpen(-1); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, []);

  // Caption title scrambles when the shown service changes (not on the first show).
  useEffect(() => {
    if (shown.prev >= 0) scrambleText(capT.current, 2);
  }, [shown]);

  const show = (i: number) => {
    if (i === shownRef.current) return;
    const prev = shownRef.current;
    shownRef.current = i;
    setShown({ a: i, prev });
    active.set(i);
  };

  /** Measures the hero photo; the services frame starts exactly where it is. */
  const lay = () => {
    const sv = svx.current;
    const hero = document.getElementById("hero");
    const himg = document.getElementById("himg");
    if (!sv || !hero || !himg) return;
    const r = himg.getBoundingClientRect();
    const f: Frame = { l: r.left, t: r.top - hero.getBoundingClientRect().top, w: r.width, h: r.height };
    SVR.current = f;
    if (isMob()) {
      sv.style.removeProperty("--fx");
      return;
    }
    const h1 = hero.querySelector(".h1")?.getBoundingClientRect();
    sv.style.setProperty("--fx", f.l + "px");
    sv.style.setProperty("--fy", f.t + "px");
    sv.style.setProperty("--fw", f.w + "px");
    sv.style.setProperty("--fhh", f.h + "px");
    if (h1) sv.style.setProperty("--lx", h1.left + "px");
    const lh = inn.current?.scrollHeight ?? 0;
    sv.style.minHeight = Math.max(innerHeight, f.t + Math.max(f.h + 44, lh) + 40) + "px";
  };

  const openSvc = (i: number, toggle?: boolean) => {
    if (toggle && openRef.current === i && isMob()) {
      openRef.current = -1;
      setOpen(-1);
      return;
    }
    lastOpen.current = i;
    openRef.current = i;
    setOpen(i);
    show(i);
    later(() => {
      resize();
      lay();
    }, 560);
  };

  useCorpAction("serviceGo", (i: number) => {
    openSvc(i);
    scrollTo("services");
  });

  // Scroll: zoom frame + hero state (only once the intro is done: root .zon).
  const zoom = () => {
    const sv = svx.current;
    const f = fig.current;
    const root = rootEl();
    const hero = document.getElementById("hero");
    const zf = document.getElementById("zf");
    if (!sv || !f || !root || !hero || !zf || !root.classList.contains("zon")) return;
    if (!SVR.current) lay();
    const R = SVR.current;
    if (!R) return;
    const vh = innerHeight;
    const r = sv.getBoundingClientRect();
    if (isMob()) {
      zf.classList.remove("mv");
      const fr = f.getBoundingClientRect();
      f.style.setProperty("--fp", eio(clamp(1 - (fr.top - vh * 0.58) / (vh * 0.38))).toFixed(3));
      return;
    }
    const ht = hero.getBoundingClientRect().top;
    const p = clamp(1 - r.top / vh);
    const on = ht < -1 && r.top > 0;
    if (on) {
      zf.classList.add("mv");
      zf.style.top = R.t + "px";
      zf.style.left = R.l + "px";
      zf.style.width = R.w + "px";
      zf.style.height = R.h + "px";
      zf.style.setProperty("--zp", eio(clamp((p - 0.25) / 0.7)).toFixed(3));
    } else zf.classList.remove("mv");
    sv.classList.toggle("arr", r.top <= 0);
    // Keep the shorter of list / frame level with the taller one while scrolling through.
    const el = inn.current;
    if (el) {
      const lh = el.offsetHeight;
      const fh = R.h;
      const d = Math.abs(lh - fh);
      const hh = parseFloat(getComputedStyle(root).getPropertyValue("--hh")) || 64;
      const t = clamp(hh + 30 - r.top - R.t, 0, d);
      el.style.transform = lh < fh ? `translateY(${t}px)` : "";
      f.style.transform = lh >= fh ? `translateY(${t}px)` : "";
    }
    hero.classList.toggle("zm", on || r.top <= 0);
    hero.style.setProperty("--zp", p.toFixed(3));
  };
  useCorpScroll(zoom);
  useCorpResize(() => later(lay, 60));

  useEffect(() => {
    later(lay, 80);
    later(lay, 900);
     
  }, []);

  useOffView(svx);

  const cur = list[shown.a];
  return (
    <section className="sv7" id="services" ref={svx}>
      {" "}
      <div className="sv7l" id="sv7l">
        <div className="sv7in" ref={inn}>
          {" "}
          <div className="lbl mono">
            <b>{T.num}</b>
            {T.label}
          </div>{" "}
          <SplitHeading h={content.headings.services} />{" "}
          <ol
            className="sv7r"
            id="sv6r"
            onMouseLeave={() => {
              if (!isMob()) show(lastOpen.current);
            }}
          >
            {list.map((s, i) => (
              <li
                key={i}
                className={"svi" + (open === i ? " op" : "") + (shown.a === i ? " hv" : "")}
                data-c="Open"
                onMouseEnter={() => {
                  if (!isMob()) show(i);
                }}
              >
                <button type="button" className="svh7" onClick={() => openSvc(i, true)}>
                  <span className="mono">{pad(i + 1)}</span>
                  <h3>{s.title}</h3>
                  <span className="pl" aria-hidden="true" />
                </button>
                <div className="svb">
                  <div>
                    <p>{s.text}</p>
                    <div className="tags">
                      {s.tags.map((t, k) => (
                        <span key={k}>{t}</span>
                      ))}
                    </div>
                    <button className="lnk mono" data-pre-s={i} data-c="Quote" onClick={() => act.openQuote()}>
                      {T.quote}
                      <Arrow />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>{" "}
        </div>
      </div>{" "}
      <figure className="sv7f" id="sv6f" ref={fig}>
        <div className="sv6fi" id="sv6fi">
          {list.map((s, i) => (
            <img
              key={i}
              src={img.src(s.img) || undefined}
              alt={s.title}
              data-m={img.meta(s.img) || undefined}
              className={i === shown.a ? "on" : i === shown.prev ? "was" : undefined}
            />
          ))}
        </div>
        <figcaption className="mono">
          <span id="sv6c">{pad(shown.a + 1)}</span>
          <small>{` / ${pad(n)}`}</small>
          <span className="sv6t" id="sv6t" key={shown.a} ref={capT}>
            {cur?.title}
          </span>
        </figcaption>
      </figure>{" "}
    </section>
  );
}
