"use client";
/* eslint-disable @next/next/no-img-element */
/* #cs — the case overlay: project header, the photos as a drifting masonry
   ("drift": columns float with scroll and mouse, hovered frames push their
   neighbours), a single column ("stack", mobile) or a contact sheet ("sheet"),
   and a strip of more projects. It scrolls with its own Lenis instance while the
   page's Lenis is stopped. Opening a case puts /work/<slug> in the address bar;
   back/forward close and reopen it.

   #csh — the contact sheet under the header's Contact button (CaseSheet). */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { useCorp, useCorpAction, useCorpResize } from "../state/CorpProvider";
import { useQuoteSnapshot } from "../state/quote-bridge";
import { clamp, isMob, p4, pad, prefersReducedMotion, store } from "../lib/util";
import type { Case, ImgId } from "../content/types";

const T = {
  all: "← All projects",
  work: "Work",
  prev: "Prev",
  next: "Next",
  close: "Close ×",
  views: [
    ["drift", "Drift"],
    ["stack", "Stack"],
    ["sheet", "Sheet"],
  ] as const,
  bar: { drift: "scroll and move your mouse", stack: "scroll to stack them", sheet: "contact sheet" },
  frames: (n: number) => `${n} frames`,
  cols2: "2 columns",
  cols3: "3",
  hint: "Click any frame to view it large · ← → to browse",
  empty: "The images for this project are still to be added",
  more: "More projects",
  allShort: "All projects",
  left: "Scroll left",
  right: "Scroll right",
  top: "Top ↑",
  here: "You are here",
  open: "Open",
  view: "View",
  image: (title: string, k: number) => `${title}, image ${k}`,
  meta: { client: "Client", location: "Location", discipline: "Discipline", year: "Year", frames: "Frames", camera: "Camera" },
};

type View = "drift" | "stack" | "sheet";

/* Drift motion settings (the design's MOT) and per-column speeds. */
const MOT = { par: 1, mouse: 1, smooth: 0.5, zoom: 1, push: 1 };
const DSP = [-0.09, 0.05, -0.035, 0.075, -0.06];
const DMX = [16, -10, 22, -14, 12];

type DriftCol = HTMLElement & { _x?: number; _y?: number };
type Layout = { build: number; v: number; C: number; cols: number[][] };

/** Drift columns: masonry by orientation (tallest first, into the shortest column), each column in order. */
function driftCols(ratios: number[], C: number, stg: number, cw: number, gap: number) {
  const cols = Array.from({ length: C }, (_, i) => ({ h: i % 2 ? stg / cw : 0, items: [] as number[] }));
  ratios
    .map((r, k) => ({ k, r }))
    .sort((a, b) => b.r - a.r)
    .forEach((d) => {
      const c = cols.reduce((a, b) => (b.h < a.h ? b : a));
      c.items.push(d.k);
      c.h += d.r + gap / cw;
    });
  return cols.map((c) => c.items.sort((a, b) => a - b));
}

export function CaseOverlay() {
  const { content, img, act, lenis, scrollTo, mouse, initialCase } = useCorp();
  const cases = content.cases;
  const n = cases.length;
  const base = content.links.lang[content.lang];

  const csRef = useRef<HTMLDivElement>(null);
  const cscRef = useRef<HTMLDivElement>(null);
  const cprRef = useRef<HTMLElement>(null);
  const cvdRef = useRef<HTMLDivElement>(null);
  const cvtrRef = useRef<HTMLDivElement>(null);

  const [on, setOn] = useState(false);
  const [idx, setIdx] = useState(-1);
  const [build, setBuild] = useState(0);
  const [view, setView] = useState<View>("drift");
  const [barView, setBarView] = useState<View>("drift");
  const [mc, setMc] = useState(3);
  const [sw, setSw] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);

  const onRef = useRef(false);
  const idxRef = useRef(-1);
  const viewRef = useRef<View>("drift");
  const mcRef = useRef(3);
  const buildRef = useRef(0);
  const csL = useRef<Lenis | null>(null);
  const hover = useRef<{ cur: Element | null; cand: Element | null; since: number }>({ cur: null, cand: null, since: 0 });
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

  useLayoutEffect(() => {
    const v = +(store.get("mw10-mc") || 3);
    mcRef.current = v === 2 ? 2 : 3;
    setMc(mcRef.current);  
  }, []);

  const p: Case | undefined = idx >= 0 ? cases[idx] : undefined;
  const ratios = p ? p.imgs.map((id) => img.orient(id)) : [];

  /** Lays the drift gallery out for the current width / view / column choice. */
  const layDrift = () => {
    const g = cvdRef.current;
    const cs = csRef.current;
    const c = idxRef.current >= 0 ? cases[idxRef.current] : undefined;
    if (!g || !cs || !c) return;
    const W = g.clientWidth || innerWidth;
    const mob = isMob();
    const stack = viewRef.current === "stack";
    const C = stack ? 1 : W > 1500 ? 5 : W > 900 ? 4 : mob ? mcRef.current : 2;
    const gap = parseFloat(getComputedStyle(g).columnGap) || 16;
    const cw = (W - gap * (C - 1)) / C;
    const stg = C > 1 && !stack ? (mob ? 34 : Math.min(110, Math.max(40, innerWidth * 0.06))) * (+getComputedStyle(cs).getPropertyValue("--stag") || 1) : 0;
    const rs = c.imgs.map((id) => img.orient(id));
    hover.current.cur = null;
    setLayout((l) => ({ build: buildRef.current, v: (l?.v ?? 0) + 1, C, cols: driftCols(rs, C, stg, cw, gap) }));
  };

  /* ----- open / close ----- */

  const caseUrl = (i: number) => `${base}/work/${cases[i].slug}`;

  const doBuild = (i: number) => {
    idxRef.current = i;
    buildRef.current++;
    setIdx(i);
    setBarView(viewRef.current === "drift" ? "drift" : "sheet");
    setBuild(buildRef.current);
  };

  /** history: "push" (opened by the user), "replace" (swapped while open), "none" (from the URL). */
  const openCase = (index: number, swap?: boolean, history: "auto" | "none" = "auto") => {
    if (!n) return;
    const i = ((index % n) + n) % n;
    if (history === "auto") {
      const url = caseUrl(i);
      if (onRef.current) window.history.replaceState(window.history.state, "", url);
      else window.history.pushState({ corpCase: cases[i].slug }, "", url);
    }
    if (swap && onRef.current) {
      setSw(true);
      later(() => doBuild(i), 420);
      return;
    }
    doBuild(i);
    if (!onRef.current) {
      onRef.current = true;
      setOn(true);
    }
  };

  const closeCase = (fromHistory = false) => {
    if (!fromHistory) {
      const st = window.history.state as { corpCase?: string } | null;
      if (st?.corpCase) window.history.back();
      else if (location.pathname !== base) window.history.replaceState(window.history.state, "", base);
    }
    if (!onRef.current) return;
    onRef.current = false;
    setOn(false);
  };

  const allProjects = () => {
    closeCase();
    later(() => scrollTo("work"), 120);
  };

  useCorpAction("openCase", (i: number, swap?: boolean) => openCase(i, swap));
  useCorpAction("closeCase", () => closeCase());

  // On: class + page scroll handover + the overlay's own Lenis.
  useLayoutEffect(() => {
    const cs = csRef.current;
    if (!cs) return;
    cs.classList.toggle("on", on);
    if (!on) return;
    lenis()?.stop();
    if (!prefersReducedMotion()) csL.current = new Lenis({ wrapper: cs, content: cscRef.current!, lerp: 0.05 + 0.13 * (1 - MOT.smooth), smoothWheel: true, syncTouch: false });
    return () => {
      csL.current?.destroy();
      csL.current = null;
      lenis()?.start();
    };
  }, [on, lenis]);

  // After each build: back to the top, lay out, reveal, centre the current project in the strip.
  useLayoutEffect(() => {
    if (!build) return;
    const cs = csRef.current;
    const csc = cscRef.current;
    if (!cs || !csc) return;
    cs.scrollTop = 0;
    csL.current?.scrollTo(0, { immediate: true });
    layDrift();
    later(() => csL.current?.resize(), 400);
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { root: cs, threshold: 0.04 },
    );
    csc.querySelectorAll("#cvs figure,.cvn").forEach((f) => io.observe(f));
    const raf = requestAnimationFrame(() => setSw(false));
    const tr = cvtrRef.current;
    let onWheel: ((e: WheelEvent) => void) | null = null;
    if (tr) {
      const cur = tr.querySelector<HTMLElement>(".cur");
      if (cur) later(() => tr.scrollTo({ left: cur.offsetLeft - tr.clientWidth / 2 + cur.offsetWidth / 2 }), 60);
      // Vertical wheel scrolls the strip sideways while it can.
      onWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tr.scrollWidth > tr.clientWidth) {
          const m = tr.scrollLeft;
          tr.scrollLeft += e.deltaY;
          if (tr.scrollLeft !== m) {
            e.preventDefault();
            e.stopPropagation();
          }
        }
      };
      tr.addEventListener("wheel", onWheel, { passive: false });
    }
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      if (tr && onWheel) tr.removeEventListener("wheel", onWheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [build]);

  // After each drift layout: even out the column bottoms, reveal frames.
  useLayoutEffect(() => {
    const g = cvdRef.current;
    const cs = csRef.current;
    if (!g || !cs || !layout || layout.build !== buildRef.current) return;
    const cols = [...g.querySelectorAll<DriftCol>(".dcol")];
    cols.forEach((c) => {
      c._x = 0;
      c._y = 0;
    });
    let raf = 0;
    if (viewRef.current !== "stack")
      raf = requestAnimationFrame(() => {
        const hs = cols.map((c) => c.offsetHeight);
        const top = Math.max(...hs);
        cols.forEach((c, i) => {
          const d = top - hs[i];
          if (d < 3) return;
          const fr = [...c.querySelectorAll<HTMLElement>(".fr")].pop();
          if (!fr) return;
          const h0 = fr.offsetHeight;
          fr.style.aspectRatio = "auto";
          fr.style.height = Math.min(h0 * 1.45, h0 + d).toFixed(1) + "px";
        });
      });
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { root: cs, threshold: 0.02 },
    );
    g.querySelectorAll(".di").forEach((f) => io.observe(f));
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [layout]);

  useCorpResize(() => {
    if (onRef.current) layDrift();
  });

  /* ----- drift hover + per-frame loop ----- */

  useEffect(() => {
    if (!on) return;
    const cs = csRef.current;
    if (!cs) return;
    const RM = prefersReducedMotion();
    let csx = 0;
    let csy = 0;
    let raf = 0;

    // Hovered frame grows; neighbours within 40px are pushed away from it.
    const dHover = (f: Element | null) => {
      const g = cvdRef.current;
      if (isMob() || viewRef.current !== "drift" || !g) return;
      const H = hover.current;
      if (f === H.cur) return;
      H.cur = f;
      const z = 1 + 0.06 * MOT.zoom;
      const P = MOT.push;
      const all = [...g.querySelectorAll<HTMLElement>(".di")];
      if (!f) {
        g.classList.remove("hz");
        all.forEach((d) => {
          d.classList.remove("hz", "nb");
          d.style.setProperty("--px", "0px");
          d.style.setProperty("--py", "0px");
        });
        return;
      }
      g.classList.add("hz");
      g.style.setProperty("--hz", String(z));
      const fr = f.getBoundingClientRect();
      const cx = fr.left + fr.width / 2;
      const cy = fr.top + fr.height / 2;
      all.forEach((d) => {
        if (d === f) {
          d.classList.add("hz");
          d.classList.remove("nb");
          d.style.setProperty("--px", "0px");
          d.style.setProperty("--py", "0px");
          return;
        }
        d.classList.remove("hz");
        const r = d.getBoundingClientRect();
        const ex = Math.max(0, Math.max(fr.left - r.right, r.left - fr.right));
        const ey = Math.max(0, Math.max(fr.top - r.bottom, r.top - fr.bottom));
        const edge = Math.hypot(ex, ey);
        if (edge > 40) {
          d.classList.remove("nb");
          d.style.setProperty("--px", "0px");
          d.style.setProperty("--py", "0px");
          return;
        }
        const vx = r.left + r.width / 2 - cx;
        const vy = r.top + r.height / 2 - cy;
        const l = Math.hypot(vx, vy) || 1;
        const amt = (Math.max(fr.width, fr.height) * (z - 1) * 0.5 + 7) * P * (1 - edge / 60);
        d.classList.add("nb");
        d.style.setProperty("--px", ((vx / l) * amt).toFixed(1) + "px");
        d.style.setProperty("--py", ((vy / l) * amt).toFixed(1) + "px");
      });
    };
    // Debounced hover from the pointer position (frames move under a still pointer).
    const hvTick = () => {
      if (isMob() || viewRef.current !== "drift") return;
      const { x, y } = mouse.current;
      const el = document.elementFromPoint(x, y);
      const f = el?.closest ? el.closest("#cvd .di") : null;
      const now = performance.now();
      const H = hover.current;
      if (f !== H.cand) {
        H.cand = f;
        H.since = now;
      }
      if (f === H.cur) return;
      const d = now - H.since;
      if (f && d > (H.cur ? 70 : 100)) dHover(f);
      else if (!f && d > 220) dHover(null);
    };

    const loop = (t: number) => {
      csL.current?.raf(t);
      const mk = 0.03 + 0.09 * (1 - MOT.smooth);
      csx += (mouse.current.x / innerWidth - 0.5 - csx) * mk;
      csy += (mouse.current.y / innerHeight - 0.5 - csy) * mk;
      hvTick();
      const vh = innerHeight;
      const mob = isMob();
      const pr = cs.scrollTop / Math.max(1, cs.scrollHeight - vh);
      if (cprRef.current) cprRef.current.style.transform = `scaleX(${pr})`;
      const g = cvdRef.current;
      if (!RM && viewRef.current === "drift" && g) {
        const gr = g.getBoundingClientRect();
        const gt = gr.top;
        const baseY = clamp(vh * 0.5 - gt, -400, g.offsetHeight + 400);
        const pk = MOT.par * (mob ? 0.7 : 1);
        const mm = mob ? 0 : MOT.mouse;
        const lim = 170 * Math.max(0.3, MOT.par);
        const env = Math.min(clamp((vh - gt) / (vh * 0.9)), clamp((gr.bottom - vh * 0.55) / (vh * 0.6)));
        g.querySelectorAll<DriftCol>(".dcol").forEach((c, i) => {
          const ty = (clamp(baseY * DSP[i % 5] * pk, -lim, lim) + csy * DMX[i % 5] * -0.7 * mm) * env;
          const tx = csx * DMX[i % 5] * -1.4 * mm * env;
          c._y = (c._y ?? 0) + (ty - (c._y ?? 0)) * 0.18;
          c._x = (c._x ?? 0) + (tx - (c._x ?? 0)) * 0.18;
          c.style.transform = `translate3d(${c._x.toFixed(2)}px,${c._y.toFixed(2)}px,0)`;
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on, mouse]);

  /* ----- keyboard, history ----- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!onRef.current) return;
      if (document.getElementById("lb")?.classList.contains("on")) return;
      if (document.getElementById("qm")?.classList.contains("on")) return;
      if (e.key === "ArrowRight") openCase(idxRef.current + 1, true);
      else if (e.key === "ArrowLeft") openCase(idxRef.current - 1, true);
      else if (e.key === "Escape") closeCase();
    };
    const fromUrl = () => {
      const m = location.pathname.match(/\/work\/([^/]+)\/?$/);
      const slug = m ? decodeURIComponent(m[1]) : "";
      return slug ? cases.findIndex((c) => c.slug === slug) : -1;
    };
    const onPop = () => {
      const i = fromUrl();
      if (i >= 0) {
        if (i !== idxRef.current || !onRef.current) openCase(i, onRef.current, "none");
      } else closeCase(true);
    };
    addEventListener("keydown", onKey);
    addEventListener("popstate", onPop);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("popstate", onPop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // /corporate/work/<slug>: open that case straight away.
  useEffect(() => {
    if (!initialCase) return;
    const i = cases.findIndex((c) => c.slug === initialCase);
    if (i >= 0 && !onRef.current) openCase(i, false, "none");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----- render ----- */

  const nx = p ? cases[(idx + 1) % n] : undefined;
  const pv = p ? cases[(idx - 1 + n) % n] : undefined;
  const N = p?.imgs.length ?? 0;
  const op = p ? p.cover || p.imgs[0] : undefined;
  const m0 = op ? content.camera[op] : undefined;
  const mt: [string, string | number][] = p ? [[T.meta.client, p.client], [T.meta.location, p.city], [T.meta.discipline, p.disc]] : [];
  if (p?.year) mt.push([T.meta.year, p.year]);
  if (N) mt.push([T.meta.frames, N]);
  if (m0) mt.push([T.meta.camera, "LUMIX " + m0.cam]);

  const cap = (id: ImgId, k: number) => {
    const cm = content.camera[id];
    return (
      <>
        <span>
          {p4(k + 1)} / {p4(N)}
        </span>
        {img
          .meta(id)
          .split("|")
          .map((x, j) => (
            <span key={j}>{x}</span>
          ))}
        {cm?.dt ? <span>{cm.dt.split("-").reverse().join(".")}</span> : null}
      </>
    );
  };

  const lb = (k: number) => act.openLightbox(idxRef.current, k);
  const lay = layout && layout.build === build ? layout : null;
  let dn = 0;

  return (
    <div id="cs" data-lenis-prevent="" aria-hidden={!on} data-view={idx >= 0 ? view : undefined} ref={csRef}>
      {" "}
      <div className="csb mono">
        {" "}
        <button className="cba" id="csAll" data-c="Back" onClick={allProjects}>
          {T.all}
        </button>{" "}
        <span className="ccr" id="csk">
          {p ? (
            <>
              <button data-all="" onClick={allProjects}>
                {T.work}
              </button>{" "}
              <span>/</span> {p.client}
            </>
          ) : (
            T.work
          )}
        </span>{" "}
        <div className="cpn">
          <button id="csPrev" data-c={pv ? `${T.prev} · ${pv.client}` : T.prev} onClick={() => openCase(idxRef.current - 1, true)}>
            ←
          </button>
          <span id="csN">{pad((p ? idx : 0) + 1) + " / " + pad(n)}</span>
          <button id="csNext" data-c={nx ? `${T.next} · ${nx.client}` : T.next} onClick={() => openCase(idxRef.current + 1, true)}>
            →
          </button>
        </div>{" "}
        <div className="cvw" id="cvw">
          {T.views.map(([v, label]) => (
            <button
              key={v}
              data-cv={v}
              className={(v === "stack" ? "mobo" : "") + (view === v ? (v === "stack" ? " on" : "on") : "") || undefined}
              onClick={() => {
                viewRef.current = v;
                setView(v);
                setBarView(v);
                later(() => {
                  layDrift();
                  csL.current?.resize();
                }, 30);
              }}
            >
              {label}
            </button>
          ))}
        </div>{" "}
        <button id="csx" data-c="Close" onClick={() => closeCase()}>
          {T.close}
        </button>{" "}
        <i className="cpr" id="cpr" ref={cprRef} />{" "}
      </div>{" "}
      <div id="csc" ref={cscRef} className={sw ? "sw" : undefined}>
        {p ? (
          <Fragment key={build}>
            <header className="cvh">
              <div className="cvt">
                <span className="mono">
                  {pad(idx + 1)} · {p.disc}
                  {p.year ? " · " + p.year : ""}
                </span>
                <h3>
                  {p.client} <em>{p.title}</em>
                </h3>
              </div>
              <div className="cvr">
                <p className="cvd">{p.desc}</p>
                <dl className="cvm mono">
                  {mt.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </header>
            {N > 1 ? (
              <>
                <div className="cvbar mono">
                  <span>
                    {T.frames(N)} · {T.bar[barView]}
                  </span>
                  <span className="cvmc">
                    {([2, 3] as const).map((c) => (
                      <button
                        key={c}
                        data-mc={c}
                        className={mc === c ? "on" : ""}
                        onClick={() => {
                          mcRef.current = c;
                          setMc(c);
                          store.set("mw10-mc", String(c));
                          layDrift();
                          later(() => csL.current?.resize(), 60);
                        }}
                      >
                        {c === 2 ? T.cols2 : T.cols3}
                      </button>
                    ))}
                  </span>
                  <span>{T.hint}</span>
                </div>
                <div className="dgal" id="cvd" ref={cvdRef} style={lay ? ({ "--dc": lay.C } as React.CSSProperties) : undefined}>
                  {lay?.cols.map((col, ci) => (
                    <div className="dcol" data-i={ci} key={`${lay.v}-${ci}`}>
                      {col.map((k) => {
                        const id = p.imgs[k];
                        const r = ratios[k];
                        const nn = dn++;
                        const style = { "--rt": (((nn * 37) % 11) - 5) * 0.55 + "deg", "--ox": (((nn * 53) % 9) - 4) * 3 + "px", "--sk": (nn % 6) * 5 + "px" } as React.CSSProperties;
                        return (
                          <figure className="di" data-k={k} data-c={T.view} key={k} style={style} onClick={() => lb(k)}>
                            <div className="fr" style={{ aspectRatio: `1/${r.toFixed(4)}` }}>
                              <img src={img.src(id) || undefined} alt={T.image(p.title, k + 1)} loading="lazy" data-m={img.meta(id) || undefined} />
                            </div>
                            <figcaption className="mono">{cap(id, k)}</figcaption>
                          </figure>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="csg" id="cvs">
                  {p.imgs.map((id, k) => (
                    <figure key={k} className={img.orient(id) > 1 ? "p" : ""} data-k={k} data-c={T.view} onClick={() => lb(k)}>
                      <div className="fr">
                        <img src={img.src(id) || undefined} alt="" loading="lazy" data-m={img.meta(id) || undefined} />
                      </div>
                      <figcaption>
                        <span>{p4(k + 1)}</span>
                        <span>{content.camera[id]?.ss || ""}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </>
            ) : null}
            {!N ? (
              <div className="cse">
                <div className="mono">{T.empty}</div>
              </div>
            ) : null}
            <div className="cvn">
              <div className="cvnh">
                <span className="mono">
                  {T.more} · {pad(idx + 1)} / {pad(n)}
                </span>
                <div className="cvna">
                  <button className="mono" data-all="" data-c="Back" onClick={allProjects}>
                    {T.allShort}
                  </button>
                  {([-1, 1] as const).map((d) => (
                    <button
                      key={d}
                      className="cvsc"
                      data-d={d}
                      aria-label={d < 0 ? T.left : T.right}
                      data-c={d < 0 ? T.prev : T.next}
                      onClick={() => {
                        const tr = cvtrRef.current;
                        tr?.scrollBy({ left: d * tr.clientWidth * 0.7, behavior: "smooth" });
                      }}
                    >
                      {d < 0 ? "←" : "→"}
                    </button>
                  ))}
                  <button
                    className="mono"
                    data-top=""
                    data-c="Top"
                    onClick={() => (csL.current ? csL.current.scrollTo(0) : csRef.current?.scrollTo({ top: 0, behavior: "smooth" }))}
                  >
                    {T.top}
                  </button>
                </div>
              </div>
              <div className="cvtr" id="cvtr" ref={cvtrRef}>
                {cases.map((q, j) => {
                  const here = j === idx;
                  const qc = q.cover || q.imgs[0];
                  return (
                    <button
                      key={j}
                      className={"cvt2" + (here ? " cur" : "")}
                      disabled={here}
                      data-n={here ? undefined : j}
                      data-c={here ? T.here : T.open}
                      onClick={here ? undefined : () => openCase(j, true)}
                    >
                      <span className="im">{q.imgs.length ? <img src={img.src(qc) || undefined} alt="" loading="lazy" /> : null}</span>
                      <span className="mono">
                        {pad(j + 1)} · {q.disc}
                      </span>
                      <b>{q.client}</b>
                      <small>{q.title}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          </Fragment>
        ) : null}
      </div>{" "}
    </div>
  );
}

/* ---------- #csh: contact sheet (header Contact button, hero "Plan a call") ---------- */

const TS = {
  lead: "Reach me directly · I reply within one working day",
  call: "Call",
  mail: "E-mail",
  quote: "Build your quote",
  quoteSub: "About 2 minutes, so I come to our call prepared",
  wa: "Prefer WhatsApp? Send a message →",
  subject: "Event photography",
};

/** #csh — call / e-mail / quote sheet. Opened with act.contactSheet(); closes on an outside click, 120px of scroll or after a choice. */
export function CaseSheet() {
  const { content, act, flag, sound, quote } = useCorp();
  const ct = content.contact;
  const q = useQuoteSnapshot(quote);
  const [open, setOpen] = useState(false);
  // Pre-filled message, frozen when the sheet opens.
  const [msg, setMsg] = useState<string | null>(null);
  const openRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const first = useRef(true);

  const set = (o: boolean) => {
    if (o === openRef.current) return;
    openRef.current = o;
    if (o) setMsg(q.callMessage);
    setOpen(o);
  };
  useCorpAction("contactSheet", (o?: boolean) => set(o ?? !openRef.current));

  useEffect(() => {
    act.contactSheetSync(open);
    flag("cshd", open);
    if (first.current) {
      first.current = false;
      return;
    }
    if (open) sound("open");
  }, [open, act, flag, sound]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest?.("#csh,#hct")) set(false);
    };
    // Scrolling the page more than 120px away from where it opened closes it too.
    const y0 = scrollY;
    const onScroll = () => {
      if (Math.abs(scrollY - y0) > 120) set(false);
    };
    document.addEventListener("click", outside);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("click", outside);
      removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(false), 150);
  };
  const waHref = msg != null ? `https://wa.me/${ct.wa}?text=${encodeURIComponent(msg)}` : `https://wa.me/${ct.wa}`;
  const mailHref = msg != null ? `mailto:${ct.mail}?subject=${encodeURIComponent(TS.subject)}&body=${encodeURIComponent(msg)}` : `mailto:${ct.mail}`;

  return (
    <div className={open ? "csh on" : "csh"} id="csh" aria-hidden={!open}>
      <span className="mono">{TS.lead}</span>
      <a href={`tel:${ct.tel}`} data-c={TS.call} onClick={choose}>
        <i>01</i>
        <b>{TS.call}</b>
        <small>{ct.disp}</small>
      </a>
      <a id="cshMail" href={mailHref} onClick={choose}>
        <i>02</i>
        <b>{TS.mail}</b>
        <small>{ct.mail}</small>
      </a>
      <button data-quote="" onClick={choose}>
        <i>03</i>
        <b>{TS.quote}</b>
        <small>{TS.quoteSub}</small>
      </button>
      <a className="csw mono" id="cshWa" href={waHref} target="_blank" rel="noopener" onClick={choose}>
        {TS.wa}
      </a>
    </div>
  );
}
