"use client";
/* #approach — "Let's talk": five steps on a timeline. A rail with the heading
   and a contact CTA; per step a title card that grows a liquid ("goo") panel
   with the details; hand-drawn line art behind it, drawn as you scroll; and a
   line that runs on from the last step down to #quote.

   Behaviour (ported from the design's engine) lives in imperative modules:
   fx/approach-timeline.ts (line, dots, active step), fx/approach-goo.ts (row
   springs, drag, shape), fx/line-art.ts (#zart), approach/useQuoteLink.ts
   (svg.zlx) and approach/useRail.ts (CTA follow, --w05). They toggle classes
   and styles on the elements below, so those elements keep constant props. */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useCorp } from "../state/CorpProvider";
import type { ApproachStep } from "../content/approach";
import { SplitHeading } from "../ui/SplitText";
import { ContactCells } from "../ui/ContactCells";
import { pad } from "../lib/util";
import { createApproachTimeline } from "../fx/approach-timeline";
import { createApproachGoo, type ApproachGoo } from "../fx/approach-goo";
import { createLineArt, type LartCache, type LineArt as LineArtRt } from "../fx/line-art";
import { LineArt } from "./approach/LineArt";
import { useQuoteLink } from "./approach/useQuoteLink";
import { useRail } from "./approach/useRail";

/** Pre-roughened line-art strokes, loaded on demand (≈180 kB). */
const loadLineArt = () => import("../content/static/line-art.json").then((m) => m.default as unknown as LartCache);

/** Step icons (64 × 64 line drawings), one per step. */
const ICONS = [
  <>
    <path d="M10 16h30a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H24l-8 7v-7h-6a4 4 0 0 1-4-4V20a4 4 0 0 1 4-4z" />
    <path d="M48 26h6a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-4v6l-7-6h-9a4 4 0 0 1-4-4v-2" />
    <path d="M15 25h20M15 30h13" />
  </>,
  <>
    <path d="M18 8h22l10 10v38H18z" />
    <path d="M40 8v10h10" />
    <path d="M24 28h18M24 34h18M24 40h10" />
    <circle cx="44" cy="48" r="8" />
    <path d="m40.5 48 2.5 2.5 4.5-5" />
  </>,
  <>
    <rect x="8" y="20" width="48" height="32" rx="3" />
    <path d="M22 20l4-7h12l4 7" />
    <circle cx="32" cy="36" r="10" />
    <circle cx="32" cy="36" r="5" />
    <path d="M48 26h3" />
  </>,
  <>
    <rect x="20" y="10" width="34" height="26" rx="1.5" />
    <rect x="15" y="16" width="34" height="26" rx="1.5" />
    <rect x="10" y="22" width="34" height="26" rx="1.5" />
    <path d="m10 42 10-9 8 7 6-5 10 9" />
    <circle cx="34" cy="30" r="2.5" />
    <path d="M27 55h10M32 50v5" />
  </>,
  <>
    <circle cx="32" cy="26" r="13" />
    <circle cx="32" cy="26" r="8" />
    <path d="m25 37-5 19 12-6 12 6-5-19" />
    <path d="m29 26 2 2 4-4" />
  </>,
];

/** The goo shape's defs: gradient fill, specular sheen, glass rim filter. */
function GooSvg({ k }: { k: number }) {
  return (
    <svg className="zgo" aria-hidden="true">
      <defs>
        <linearGradient id={`zgr${k}`} gradientUnits="userSpaceOnUse" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="s1" />
          <stop offset=".55" className="s3" />
          <stop offset="1" className="s2" />
        </linearGradient>
        <linearGradient id={`zgs${k}`} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".35" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <filter id={`zgf${k}`} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="erode" radius="1.1" result="e" />
          <feComposite in="SourceAlpha" in2="e" operator="out" result="r" />
          <feMorphology in="SourceAlpha" operator="erode" radius="5" result="e2" />
          <feGaussianBlur in="e2" stdDeviation="5" result="b2" />
          <feComposite in="SourceAlpha" in2="b2" operator="out" result="r2" />
          <feFlood floodColor="#fff" floodOpacity=".55" result="w" />
          <feComposite in="w" in2="r" operator="in" result="rim" />
          <feFlood floodColor="#fff" floodOpacity=".13" result="w2" />
          <feComposite in="w2" in2="r2" operator="in" result="bev" />
          <feMerge>
            <feMergeNode in="bev" />
            <feMergeNode in="rim" />
          </feMerge>
        </filter>
      </defs>
      <g className="zgt">
        <path className="zstk" d="" />
        <path className="zfi" style={{ fill: `url(#zgr${k})` }} d="" />
        <path className="zsp" style={{ fill: `url(#zgs${k})` }} d="" />
        <path className="zrm2" filter={`url(#zgf${k})`} d="" />
        <path className="zol" pathLength={1} />
      </g>
    </svg>
  );
}

function Step({ s, k, n }: { s: ApproachStep; k: number; n: number }) {
  const label = useCorp().content.ui.approach.step;
  return (
    <article className="zr l">
      <i className="zdot" aria-hidden="true" />
      <div className="zrm">
        <GooSvg k={k} />
        <div className="z1 zb1">
          <span className="mono zn">
            <span>{label}</span>
            <span>{`${pad(k + 1)} / ${pad(n)}`}</span>
          </span>
          <span className="zbw">
            <b className="zbig">{pad(k + 1)}</b>
          </span>
          <h4>{s.title}</h4>
        </div>
        <div className="z2 zb2">
          <div className="zb2h">
            <span className="mono z2k">{s.kicker}</span>
            <span className="zart" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[k % ICONS.length]}
              </svg>
            </span>
          </div>
          {s.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {s.facts.length > 0 && (
            <ul>
              {s.facts.map(([label, value], i) => (
                <li key={i} style={{ "--i": i } as CSSProperties}>
                  <span className="mono">{label}</span>
                  <b>{value}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
        <i className="zcl" aria-hidden="true" />
      </div>
    </article>
  );
}

export function Approach() {
  const { content, rootEl, onScroll, sound, flag } = useCorp();
  const c = content.approach;
  const sec = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const cta = useRef<HTMLDivElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const goo = useRef<ApproachGoo | null>(null);
  const lart = useRef<LineArtRt | null>(null);
  // Portal host (.corp root) and the elements rendered into it.
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [zlx, setZlx] = useState<SVGSVGElement | null>(null);
  const [probe, setProbe] = useState<SVGPathElement | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHost(rootEl()), [rootEl]);

  // Timeline + goo rows.
  useEffect(() => {
    const s = sec.current;
    const b = box.current;
    const root = rootEl();
    if (!s || !b || !root) return;
    const t = createApproachTimeline(s, b, root, { onScroll, onStep: () => sound("settle") });
    const g = createApproachGoo(b, root, { onScroll, setGrab: (on) => flag("zgrab", on) });
    goo.current = g;
    return () => {
      t.dispose();
      g.dispose();
      goo.current = null;
    };
  }, [rootEl, onScroll, sound, flag]);

  // Line art (needs the measuring path from the portal).
  useEffect(() => {
    const b = box.current;
    const svg = art.current;
    const root = rootEl();
    if (!b || !svg || !root || !probe) return;
    const l = createLineArt({ box: b, svg, probe, root }, loadLineArt(), onScroll);
    lart.current = l;
    return () => {
      l.dispose();
      lart.current = null;
    };
  }, [probe, rootEl, onScroll]);

  // Off-screen sections pause their CSS animations (.ofv).
  useEffect(() => {
    const s = sec.current;
    if (!s) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("ofv", !e.isIntersecting)), { rootMargin: "250px 0px" });
    io.observe(s);
    return () => io.disconnect();
  }, []);

  const relayout = useCallback(() => {
    goo.current?.remeasure();
    lart.current?.rebuild();
  }, []);
  useRail({ wrap, rail, cta }, relayout);
  useQuoteLink(box, zlx);

  return (
    <section className="ap6" id="approach" data-nl="B" style={{ height: "auto" }} ref={sec}>
      <div className="apz">
        <div className="zl zB on" data-zc="glass" data-zm="C" ref={box}>
          <LineArt ref={art} />
          <div className="wrap" ref={wrap}>
            <aside className="zrail" ref={rail}>
              <header className="zh">
                <div className="zht">
                  <div className="lbl mono">
                    <b>{c.num}</b>
                    {" " + c.label}
                  </div>
                  <SplitHeading h={c.heading} />
                </div>
                <div className="zhr">
                  <p className="txt">{c.lead}</p>
                </div>
              </header>
              <div className="zcta" ref={cta}>
                <span className="mono zctk">{c.ctaKicker}</span>
                <p className="zctp">{c.ctaText}</p>
                <ContactCells keys={["quote", "call", "wa", "mail"]} col cls="zrc" qcell />
                <ContactCells keys={["quote", "call", "wa", "mail"]} down lab cls="zrr" qcell />
              </div>
            </aside>
            <div className="ztl">
              <i className="zln" aria-hidden="true">
                <s />
                <b />
              </i>
              {c.steps.map((s, k) => (
                <Step key={k} s={s} k={k} n={c.steps.length} />
              ))}
            </div>
          </div>
        </div>
      </div>
      {host &&
        createPortal(
          <>
            <svg className="zlx" aria-hidden="true" ref={setZlx}>
              <g>
                <path className="t" />
                <path className="f" />
                <circle className="hd h" r="9" />
                <circle className="hd" r="4.5" />
                <circle className="en h" r="8" />
                <circle className="en" r="4" />
              </g>
            </svg>
            <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
              <path ref={setProbe} />
            </svg>
          </>,
          host,
        )}
    </section>
  );
}
