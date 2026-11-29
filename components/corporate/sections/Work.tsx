"use client";
/* eslint-disable @next/next/no-img-element */
/* #work — filters, the project rows and the camera-style preview (photo stack,
   on-screen display with the cover's camera data, project details).
   Desktop: hovering a row shows it, clicking opens the case overlay.
   Mobile: rows stack under the sticky preview while scrolling (.stk, --k, --dp);
   the last stacked row is selected (.pk) and shown in the #px* panel, whose
   button opens the case. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCorp, useCorpAction, useCorpResize, useCorpScroll } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import { Arrow } from "../ui/Arrow";
import { isMob, p4, pad, prefersReducedMotion } from "../lib/util";
import { scramble } from "../lib/text";
import { workContent } from "../content/work";
import type { Case } from "../content/types";
import { useOffView } from "./Hero";

const T = {
  hudFolders: (n: number) => `PLAYBACK // ${n} FOLDERS`,
  hudFilter: (l: string) => `FILTER: ${l.toUpperCase()}`,
  client: "Client",
  location: "Location",
  year: "Year",
  discipline: "Discipline",
  visit: "Visit project ",
  toAdd: "Images to add",
  frames: (n: number) => `${n} frames`,
  viewCase: "View case",
};

/* OSD fallbacks for projects without camera data (the design's values). */
const SS = ["1/250", "1/200", "1/160", "1/320", "1/125", "1/400"];
const AP = ["F2.8", "F2.0", "F4.0", "F1.8", "F3.5", "F2.5"];
const ISO = ["ISO 800", "ISO 1600", "ISO 640", "ISO 3200", "ISO 400", "ISO 1250"];
const FL = ["35mm", "50mm", "85mm", "24mm", "70mm", "28mm"];

const coverOf = (p: Case) => p.cover || p.imgs[0];

export function Work() {
  const { content, img, act, resize } = useCorp();
  const W = workContent(content);
  const cases = content.cases;
  const workRef = useRef<HTMLElement>(null);
  const pvRef = useRef<HTMLDivElement>(null);
  const pxtRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stackRefs = useRef<(HTMLElement | null)[]>([]);
  const [filter, setFilter] = useState("all");
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState(-1);
  /** Mobile: stuck flags of the visible rows (null on desktop). */
  const [stuck, setStuck] = useState<boolean[] | null>(null);
  const curRef = useRef(-1);
  const selRef = useRef(-1);
  const manual = useRef(-1);
  const filterRef = useRef("all");
  const zTop = useRef(1);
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

  const visible = (p: Case, f: string) => f === "all" || p.cat.includes(f);

  /** Shows project i in the preview: its photo slides in on top of the stack. */
  const show = (i: number) => {
    if (i === curRef.current) return;
    curRef.current = i;
    setCur(i);
    const el = stackRefs.current[i];
    if (!el) return;
    el.classList.remove("in");
    void el.offsetWidth;
    el.style.zIndex = String(++zTop.current);
    el.classList.add("in");
    if (el instanceof HTMLImageElement && !el.dataset.m) {
      const m = img.meta(coverOf(cases[i]));
      if (m) el.dataset.m = m;
    }
  };

  /** Mobile: the preview's offset, so rows stack right below it. */
  const mPvb = () => {
    const pv = pvRef.current;
    const work = workRef.current;
    if (!isMob() || !pv || !work) return;
    work.style.setProperty("--pvb", pv.offsetHeight + (parseFloat(getComputedStyle(pv).top) || 58) + "px");
  };

  /** Mobile: select project i (details panel). */
  const mSel = (i: number) => {
    show(i);
    selRef.current = i;
    setSel(i);
    const r = rowRefs.current[i]?.querySelector<HTMLElement>(".t span");
    if (r?.dataset.o) scramble(r);
    requestAnimationFrame(mPvb);
    later(mPvb, 620);
  };

  // The panel title scrambles in on every selection (it is keyed by the selection).
  useEffect(() => {
    if (sel >= 0) scramble(pxtRef.current);
  }, [sel]);

  const applyFilter = (f: string) => {
    filterRef.current = f;
    setFilter(f);
    const first = cases.findIndex((p) => visible(p, f));
    if (first >= 0) show(first);
    later(resize, 700);
  };
  useCorpAction("workFilter", applyFilter);

  // First project on screen; mobile re-runs the slide-in once the page has settled.
  useLayoutEffect(() => {
    curRef.current = -1;
    show(0);
    later(() => {
      if (isMob()) {
        curRef.current = -1;
        show(0);
      }
      mPvb();
    }, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useCorpResize(() => later(mPvb, 80));

  // Mobile stacking while scrolling through the list.
  useCorpScroll(() => {
    const work = workRef.current;
    if (!isMob() || !work) {
      if (stuck) setStuck(null);
      return;
    }
    const r = work.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    mPvb();
    const idx = cases.map((_, i) => i).filter((i) => visible(cases[i], filterRef.current));
    const rows = idx.map((i) => rowRefs.current[i]);
    if (!rows.length) return;
    const top = parseFloat(getComputedStyle(work).getPropertyValue("--pvb")) || 300;
    const st = rows.map((w, k) => !!w && w.getBoundingClientRect().top <= top + Math.min(k, 8) * 7 + 1.5);
    if (!stuck || stuck.length !== st.length || stuck.some((v, k) => v !== st[k])) setStuck(st);
    let lk = -1;
    st.forEach((v, k) => {
      if (v) lk = k;
    });
    if (lk < 0) lk = 0;
    const li = idx[lk];
    if (manual.current >= 0) {
      const mk = idx.indexOf(manual.current);
      if (mk >= 0 && lk > mk) manual.current = -1;
      else return;
    }
    if (li !== selRef.current) mSel(li);
  }, [stuck]);

  useOffView(workRef);

  // Per-row mobile stacking vars (index among the visible rows).
  const vis = cases.map((p) => visible(p, filter));
  const total = stuck ? stuck.filter(Boolean).length : 0;
  const rowStyle: (React.CSSProperties | undefined)[] = [];
  const rowStk: boolean[] = [];
  if (stuck) {
    let k = 0;
    let d = 0;
    cases.forEach((_, i) => {
      if (!vis[i]) return;
      const s = !!stuck[k];
      if (s) d++;
      rowStk[i] = s;
      rowStyle[i] = { "--k": Math.min(k, 8), "--dp": s ? Math.min(total - d, 8) : 0 } as React.CSSProperties;
      k++;
    });
  }

  // OSD: the cover's camera data, or the design's placeholder values.
  const p = cases[cur];
  const N = p?.imgs.length ?? 0;
  const cover = p ? coverOf(p) : undefined;
  const m = cover ? content.camera[cover] : undefined;
  const fn = m ? (m.fn.match(/(\d+)\.jpg$/) || [])[1] : undefined;
  const osd = m
    ? { cam: "LUMIX " + m.cam, fmt: "JPG · " + m.w + "×" + m.h, file: fn ? "P" + p4(+fn) : "100-" + p4(1000 + cur), ss: m.ss, ap: m.ap.toUpperCase(), iso: "ISO " + m.iso, fl: m.fl, ev: m.dpi + " DPI" }
    : { cam: "LUMIX", fmt: "JPG", file: "100-" + p4(1000 + cur * 37), ss: SS[cur % 6], ap: AP[(cur * 2) % 6], iso: ISO[(cur * 5) % 6], fl: FL[(cur * 3) % 6], ev: "DATA TO ADD" };
  const ci = p && cover ? Math.max(0, p.imgs.indexOf(cover)) : 0;
  const cnt = N ? p4(ci + 1) + "/" + p4(N) : "0000/0000";
  const fLabel = W.filters.find((f) => f.key === filter)?.label ?? filter;
  const sp = sel >= 0 ? cases[sel] : undefined;
  const RM = prefersReducedMotion();

  return (
    <section className="work wrap wc" id="work" data-v="B" ref={workRef}>
      {" "}
      <div className="shead">
        {" "}
        <div>
          <div className="lbl mono">
            <b>{W.num}</b>
            {" " + W.label}
          </div>
          <SplitHeading h={content.headings.work} />
        </div>{" "}
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <div className="flt" id="flt">
            {W.filters.map((f) => (
              <button key={f.key} className={filter === f.key ? "on" : undefined} data-f={f.key} onClick={() => applyFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>{" "}
      </div>{" "}
      <div className="hud mono">
        <span id="hudn">{T.hudFolders(cases.length)}</span>
        <span id="hudf" key={filter}>
          {T.hudFilter(fLabel)}
        </span>
        <span>{W.hudRoute}</span>
      </div>{" "}
      <div className="wk">
        {" "}
        <div className="wl" id="wl">
          {cases.map((c, i) => {
            const cls = "wr" + (i === cur ? " act" : "") + (vis[i] ? "" : " gone") + (rowStk[i] ? " stk" : "") + (i === sel ? " pk" : "");
            return (
              <div
                key={i}
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                className={cls}
                data-i={i}
                data-cat={c.cat.join(" ")}
                data-c={T.viewCase}
                style={rowStyle[i]}
                onMouseEnter={(e) => {
                  show(i);
                  if (!RM) scramble(e.currentTarget.querySelector<HTMLElement>(".t span"));
                }}
                onClick={() => {
                  if (isMob()) {
                    manual.current = i;
                    mSel(i);
                  } else act.openCase(i);
                }}
              >
                <span className="n mono">{pad(i + 1)}</span>
                <span className="t">
                  <b>{c.client}</b>
                  <span data-o={c.title}>{c.title}</span>
                </span>
                <span className="c mono">{c.city}</span>
                <span className="d mono">{c.disc}</span>
                <span className={`th ${c.imgs.length ? "" : "e"}`}>{c.imgs.length ? <img src={img.src(coverOf(c)) || undefined} alt="" /> : null}</span>
              </div>
            );
          })}
        </div>{" "}
        <div className={"pv" + (sel >= 0 ? " sel" : "")} ref={pvRef}>
          {" "}
          <div className="pvs" id="pvs">
            <i className="cn tl" />
            <i className="cn tr" />
            <i className="cn bl" />
            <i className="cn br" />
            <i className="af" />
            <div className={"osd mono" + (m ? "" : " ph")}>
              <div className="ot">
                <span>
                  <b id="xcam">{osd.cam}</b>
                  {" ▶ "}
                  <span id="xfile">{osd.file}</span>
                </span>
                <span>
                  <span id="xfmt">{osd.fmt}</span>
                  {" · L · 3:2 "}
                  <i className="bat" />
                </span>
              </div>
              <div className="ob">
                <span id="xss">{osd.ss}</span>
                <span id="xap">{osd.ap}</span>
                <span id="xiso">{osd.iso}</span>
                <span id="xfl">{osd.fl}</span>
                <span id="xev">{osd.ev}</span>
                <span className="xn" id="xcnt">
                  {cnt}
                </span>
              </div>
            </div>
            {cases.map((c, i) =>
              c.imgs.length ? (
                <img
                  key={i}
                  ref={(el) => {
                    stackRefs.current[i] = el;
                  }}
                  src={img.src(coverOf(c)) || undefined}
                  alt={c.title}
                />
              ) : (
                <div
                  key={i}
                  className="ph"
                  ref={(el) => {
                    stackRefs.current[i] = el;
                  }}
                >
                  <span className="mono">{c.client}</span>
                  <b>{c.title}</b>
                  <span className="mono">{T.toAdd}</span>
                </div>
              ),
            )}
          </div>{" "}
          <div className="pvx" id="pvx">
            <div className="pvxi">
              <div className="pvxh">
                <span className="mono" id="pxn">
                  {sp ? pad(sel + 1) + " · " + sp.disc + (sp.year ? " · " + sp.year : "") : null}
                </span>
                {sp ? (
                  <b id="pxt" key={sel} ref={pxtRef} data-o={sp.client + " · " + sp.title}>
                    {sp.client + " · " + sp.title}
                  </b>
                ) : (
                  <b id="pxt" />
                )}
              </div>
              <p id="pxd">{sp?.desc}</p>
              <div className="pvxf">
                <span className="mono" id="pxm">
                  {sp ? sp.city + (sp.imgs.length ? " · " + T.frames(sp.imgs.length) : "") : null}
                </span>
                <button
                  className="btn"
                  id="pxb"
                  type="button"
                  onClick={() => {
                    if (selRef.current >= 0) act.openCase(selRef.current);
                  }}
                >
                  {T.visit}
                  <Arrow />
                </button>
              </div>
            </div>
          </div>{" "}
          <div className="pvm">
            <p id="pvd">{p?.desc ?? "—"}</p>
            <dl className="mono">
              <div>
                <dt>{T.client}</dt>
                <dd id="pvc">{p?.client ?? "—"}</dd>
              </div>
              <div>
                <dt>{T.location}</dt>
                <dd id="pvl">{p?.city ?? "—"}</dd>
              </div>
              <div>
                <dt>{T.year}</dt>
                <dd id="pvy">{p?.year || "—"}</dd>
              </div>
              <div>
                <dt>{T.discipline}</dt>
                <dd id="pvt">{p ? p.disc + (N ? ` · ${T.frames(N)}` : "") : "—"}</dd>
              </div>
            </dl>
          </div>{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
