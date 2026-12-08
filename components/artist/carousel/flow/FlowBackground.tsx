"use client";
/* Home background, in layers that follow the stack (driven from the same scroll ref, inside the GSAP
   ticker — no React renders while scrolling):
   1 base tone: the front cover's darkened palette colour, crossfading into the next one as you scroll
     (two solid layers, opacity only: no full-screen repaint per frame);
   2 photo glow: the front cover's lqip stretched over the screen (a ~20px image upscaled = free blur);
   3 flow lines: faint dashed curves along the two lanes, dashes travelling with the scroll (optional);
   Grain + vignette sit above the cards: see <FlowOverlay>. */
import { useEffect, useRef } from "react";
import { gsap } from "../../lib/gsap";
import { lanePath, quad, waitU, type Lane } from "./path";

type Rgb = [number, number, number];
const GLOW = 0.4;
const LINE_COPIES = [0.55, 0.8, 1, 1.25, 1.6];

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const rgb = (c: Rgb) => `rgb(${c.join(",")})`;

export default function FlowBackground({
  colors,
  lqips,
  scrollRef,
  zDistance,
  lanes,
  width,
  height,
  offsetY,
  glow,
  lines,
}: {
  colors: Rgb[];
  lqips: (string | null | undefined)[];
  scrollRef: React.RefObject<number>;
  zDistance: number;
  lanes: Lane[];
  width: number;
  height: number;
  offsetY: number;
  glow: boolean;
  lines: boolean;
}) {
  const base = useRef<HTMLDivElement>(null);
  const baseNext = useRef<HTMLDivElement>(null);
  const glowA = useRef<HTMLDivElement>(null);
  const glowB = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const n = colors.length;
    if (!n) return;
    const shown: [string, string] = ["", ""];
    const tone: [string, string] = ["", ""];
    let last = NaN;
    let lineAlpha = 0.45;
    let lastMove = 0;
    const paths = svg.current ? Array.from(svg.current.querySelectorAll<SVGPathElement>("path")) : [];
    const tick = () => {
      const pos = scrollRef.current / zDistance;
      const now = performance.now();
      if (pos !== last) lastMove = now;
      // flow lines: brighter while moving, settling to a faint trace at rest
      if (lines && paths.length) {
        const target = now - lastMove < 300 ? 1 : 0.45;
        if (Math.abs(target - lineAlpha) > 0.002 || pos !== last) {
          lineAlpha += (target - lineAlpha) * 0.06;
          svg.current!.style.opacity = lineAlpha.toFixed(3);
          const off = (-pos * 60).toFixed(1);
          for (const p of paths) p.style.strokeDashoffset = off;
        }
      }
      if (pos === last) return;
      last = pos;
      const fi = wrap(Math.floor(pos), n);
      const ni = wrap(fi + 1, n);
      const f = pos - Math.floor(pos);
      if (base.current && baseNext.current) {
        const a = rgb(colors[fi]);
        const b = rgb(colors[ni]);
        if (tone[0] !== a) base.current.style.backgroundColor = tone[0] = a;
        if (tone[1] !== b) baseNext.current.style.backgroundColor = tone[1] = b;
        baseNext.current.style.opacity = f.toFixed(3);
      }
      if (glow && glowA.current && glowB.current) {
        // The card at floor(pos) and the next one crossfade, with a slight drift against the flow.
        // Ping-pong: a card keeps its layer while it is shown (layer = parity of the unwrapped index), so
        // crossing a card only swaps the image of the layer that is invisible at that moment (Safari
        // decodes a new background image asynchronously: swapping a visible layer flashes for a frame).
        const set = (slot: 0 | 1, i: number, o: number, dx: number) => {
          const el = slot ? glowB.current! : glowA.current!;
          const url = lqips[i] ? `url(${lqips[i]})` : "none";
          if (shown[slot] !== url) el.style.backgroundImage = shown[slot] = url;
          el.style.opacity = (o * GLOW).toFixed(3);
          el.style.transform = `translate3d(${(-dx * 24).toFixed(1)}px, ${(dx * 24).toFixed(1)}px, 0) scale(1.12)`;
        };
        const slot = wrap(Math.floor(pos), 2) as 0 | 1;
        set(slot, fi, 1 - f, f);
        set((1 - slot) as 0 | 1, ni, f, f - 1);
      }
    };
    gsap.ticker.add(tick);
    tick();
    return () => gsap.ticker.remove(tick);
  }, [colors, lqips, scrollRef, zDistance, glow, lines]);

  const cx = width / 2;
  const cy = height / 2 - offsetY;
  return (
    <div aria-hidden="true" data-flow-bg="" className="absolute inset-0 pointer-events-none overflow-hidden">
      <div ref={base} className="absolute inset-0" />
      <div ref={baseNext} className="absolute inset-0 will-change-[opacity]" style={{ opacity: 0 }} />
      {glow ? (
        <>
          <div ref={glowA} data-flow-glow="" className="absolute inset-0 bg-cover bg-center will-change-[opacity,transform]" style={{ opacity: 0 }} />
          <div ref={glowB} data-flow-glow="" className="absolute inset-0 bg-cover bg-center will-change-[opacity,transform]" style={{ opacity: 0 }} />
          <div className="absolute inset-0 bg-black/35" />
        </>
      ) : null}
      {lines && width ? (
        <svg ref={svg} data-flow-lines="" className="absolute inset-0" width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" style={{ opacity: 0.45 }}>
          {lanes.flatMap((lane, li) =>
            LINE_COPIES.map((k) => (
              <path key={`${li}-${k}`} d={lanePath(lane, cx, cy, k)} stroke="white" strokeOpacity={k === 1 ? 0.22 : 0.09} strokeWidth={1} strokeDasharray="2 9" vectorEffect="non-scaling-stroke" />
            )),
          )}
          {lanes.flatMap((lane, li) =>
            [1, 2, 3, 4, 5, 6].map((d) => {
              const [x, y] = quad(lane.inSeg, waitU(d));
              return <circle key={`s${li}-${d}`} cx={cx + x} cy={cy + y} r={1.6} fill="white" fillOpacity={0.35} />;
            }),
          )}
        </svg>
      ) : null}
    </div>
  );
}

/** Grain + vignette, above the cards (the far cards sink into the dark; prints rather than pixels). */
export function FlowOverlay() {
  return (
    <div aria-hidden="true" data-flow-grain="" className="absolute inset-0 pointer-events-none z-[1]">
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgb(0 0 0 / 0.6) 100%)" }} />
      <div
        className="absolute inset-0"
        style={{
          opacity: 0.05,
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
