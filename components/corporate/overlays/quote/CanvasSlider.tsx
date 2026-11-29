"use client";
/* Single-value canvas slider (the design's mkSl): a line with ticks that bumps
   under a springy thumb. Snaps to n steps; `fix` can refuse a step (the thumb
   shakes and glides back), `dim` greys ticks. Controlled: `value` is the
   committed step, `onSet(i, final)` reports drags (final = released / keyed).
   The read-outs and canvas are imperative (they follow the pointer per frame). */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useCorp } from "../../state/CorpProvider";
import { clamp, prefersReducedMotion } from "../../lib/util";
import { drawKnob, readColors, restartClass, sizeCanvas, stepThumb, type SlColors, type Thumb } from "./slider-core";

export type SliderLabel = { v: string; k?: string };

export type CanvasSliderProps = {
  id: string;
  /** Extra classes on the host (besides "sld"). */
  className?: string;
  n: number;
  value: number;
  aria: string;
  ends?: [string, string];
  lab: (i: number) => SliderLabel;
  tick?: (i: number) => string;
  every?: number;
  /** Allowed step for k (k itself when allowed). */
  fix?: (k: number) => number;
  dim?: (i: number) => boolean;
  /** Side padding of the track, measured with the canvas font (labels centred on the ends). */
  pad?: (c: CanvasRenderingContext2D, C: SlColors) => number;
  /** A refused step glides back silently (no shake / deny sound). */
  glide?: boolean;
  onSet: (i: number, final: boolean) => void;
  /** Reports the measured track padding. */
  onPad?: (pad: number) => void;
  /** Rendered between the read-out and the track. */
  before?: ReactNode;
};

type S = Thumb & { n: number; i: number; ci: number; drag: boolean; raf: number; W: number; shake: number; pad: number };
const H = 84;

type Refs = {
  P: React.RefObject<CanvasSliderProps>;
  host: React.RefObject<HTMLDivElement | null>;
  box: React.RefObject<HTMLDivElement | null>;
  cvs: React.RefObject<HTMLCanvasElement | null>;
  vO: React.RefObject<HTMLOutputElement | null>;
  kO: React.RefObject<HTMLSpanElement | null>;
  col: React.RefObject<SlColors | null>;
  rootEl: () => Element | null;
};

/** The engine's slider closures (slShow, slDraw, slRun, slTo, slPut) over the component's refs. */
function createSlider(init: { n: number; value: number }, refs: () => Refs) {
  // Ref objects are stable: the closures read .current only when they run.
  const { P, host, box, cvs, vO, kO, col, rootEl } = refs();
  const q0 = init.value / (init.n - 1);
  const s: S = { n: init.n, i: init.value, ci: init.value, p: q0, tgt: q0, bx: q0, v: 0, hold: 0, drag: false, raf: 0, W: 0, shake: 0, pad: 14 };
    const ctx = () => cvs.current?.getContext("2d") ?? null;
    const size = () => {
      const c = ctx();
      if (cvs.current && c && box.current) s.W = sizeCanvas(cvs.current, c, box.current, H) || s.W;
    };
    const show = (k: number) => {
      const o = P.current;
      const L = o.lab(k);
      const v = vO.current;
      if (v && v.textContent !== L.v) {
        v.textContent = L.v;
        restartClass(v, "fl");
      }
      if (kO.current) kO.current.textContent = L.k || "";
      host.current?.classList.toggle("lk", !!(o.fix && o.fix(k) !== k));
      box.current?.setAttribute("aria-valuenow", String(k));
      box.current?.setAttribute("aria-valuetext", L.v);
    };
    const draw = () => {
      const c = ctx();
      if (!c || !box.current) return;
      if (!s.W) size();
      if (!s.W) return;
      const o = P.current;
      const W = s.W;
      const C = (col.current ??= readColors(rootEl()));
      c.clearRect(0, 0, W, H);
      s.pad = o.pad ? o.pad(c, C) : 14;
      const L = s.pad;
      const R = W - s.pad;
      const X = (q: number) => L + q * (R - L);
      const sh = Math.sin(performance.now() / 34) * s.shake * 7;
      const ticks: number[] = [];
      const ev = o.every || 1;
      for (let i = 0; i < s.n; i += ev) ticks.push(i);
      if (ticks[ticks.length - 1] !== s.n - 1 && s.n <= 60) ticks.push(s.n - 1);
      const lab = (i: number, x: number, y: number, a: number) => {
        const t = o.tick && o.tick(i);
        if (!t) return;
        const sel = i === s.ci;
        c.font = `${sel ? 650 : 500} ${sel ? 12.5 : 11.5}px ${C.fm}`;
        c.globalAlpha = sel ? 1 : a;
        c.fillStyle = sel ? C.ac : C.fg;
        if (o.pad) {
          c.textAlign = "center";
          c.fillText(t, x, y);
          return;
        }
        c.textAlign = i === 0 ? "left" : i === s.n - 1 ? "right" : "center";
        c.fillText(t, i === 0 ? Math.max(2, x - 4) : i === s.n - 1 ? Math.min(W - 2, x + 4) : x, y);
      };
      c.font = `500 11.5px ${C.fm}`;
      c.textBaseline = "middle";
      c.lineCap = "round";
      const xp = X(s.p) + sh;
      const near = (x: number) => Math.max(0, 1 - Math.abs(x - xp) / 70);
      const da = (i: number) => (o.dim && o.dim(i) ? 0.45 : 1);
      const y0 = 48;
      const bumpH = s.hold * 17;
      const Xb = X(s.bx);
      const sg = 22 + Math.min(80, Math.abs(s.p - s.bx) * (R - L) * 0.9) + s.hold * 8;
      const Y = (x: number) => y0 - bumpH * Math.exp(-((x - Xb) ** 2) / (2 * sg * sg));
      c.beginPath();
      for (let x = L; x <= R; x += 2) {
        const y = Y(x);
        if (x === L) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = C.fg;
      c.globalAlpha = 0.28;
      c.lineWidth = 1.5;
      c.stroke();
      c.beginPath();
      for (let x = L; x <= xp; x += 2) {
        const y = Y(x);
        if (x === L) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineTo(xp, Y(xp));
      c.strokeStyle = C.ac;
      c.globalAlpha = 1;
      c.lineWidth = 2;
      c.stroke();
      ticks.forEach((i) => {
        const x = X(i / (s.n - 1));
        const y = Y(x);
        const mj = !!(o.tick && o.tick(i));
        c.beginPath();
        c.moveTo(x, y - 5);
        c.lineTo(x, y - (mj ? 13 : 8));
        c.strokeStyle = C.fg;
        c.globalAlpha = (0.22 + 0.6 * near(x)) * da(i);
        c.lineWidth = 1;
        c.stroke();
        if (mj) lab(i, x, y - 21, (0.68 + 0.32 * near(x)) * da(i));
      });
      const kt = Y(xp) + 3 + (1 - s.hold) * 7;
      drawKnob(c, xp, kt, C.ac, C.bg);
      c.globalAlpha = 0.3 * (1 - s.hold);
      c.strokeStyle = C.fg;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(xp, Y(xp));
      c.lineTo(xp, kt);
      c.stroke();
      c.globalAlpha = 1;
      o.onPad?.(s.pad);
    };
    const step = () => {
      const rm = prefersReducedMotion();
      const moving = stepThumb(s, s.drag, rm);
      if (rm) {
        s.shake = 0;
        return s.drag;
      }
      s.shake *= 0.86;
      return s.drag || moving || s.shake > 0.01;
    };
    const run = () => {
      if (s.raf) return;
      const f = () => {
        s.raf = 0;
        const go = step();
        draw();
        if (go) s.raf = requestAnimationFrame(f);
      };
      s.raf = requestAnimationFrame(f);
    };
    const to = (k: number, user: boolean) => {
      s.ci = k;
      s.tgt = k / (s.n - 1);
      if (prefersReducedMotion()) s.p = s.bx = s.tgt;
      show(k);
      const ch = k !== s.i;
      s.i = k;
      if (ch || user) P.current.onSet(k, !!user);
      run();
    };
    const put = (k: number) => {
      s.i = s.ci = k;
      s.tgt = k / (s.n - 1);
      show(k);
      run();
    };
  return { s, show, draw, run, to, put, size };
}

export function CanvasSlider(props: CanvasSliderProps) {
  const { sound, rootEl, mode } = useCorp();
  const P = useRef(props);
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const vO = useRef<HTMLOutputElement>(null);
  const kO = useRef<HTMLSpanElement>(null);
  const col = useRef<SlColors | null>(null);
  const inst = useRef<ReturnType<typeof createSlider> | null>(null);
  if (inst.current == null) inst.current = createSlider(props, () => ({ P, host, box, cvs, vO, kO, col, rootEl }));

  // Latest props; follow an external value; redraw (fix / dim / labels may have changed).
  useLayoutEffect(() => {
    P.current = props;
    const a = inst.current!;
    const s = a.s;
    if (props.value !== s.i && !s.drag) a.put(props.value);
    else {
      a.show(s.drag ? s.ci : s.i);
      a.draw();
    }
  });

  // Pointer, keyboard, resize.
  useEffect(() => {
    const a = inst.current!;
    const s = a.s;
    const b = box.current!;
    const h = host.current!;
    const cv = cvs.current!;
    const qx = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const pd = s.pad || 14;
      return clamp((e.clientX - r.left - pd) / Math.max(1, r.width - 2 * pd));
    };
    const move = (q: number) => {
      s.tgt = q;
      const k = Math.round(q * (s.n - 1));
      if (k !== s.ci) {
        s.ci = k;
        a.show(k);
        sound("tick", k / (s.n - 1));
        const o = P.current;
        if (!o.fix || o.fix(k) === k) {
          if (k !== s.i) {
            s.i = k;
            o.onSet(k, false);
          }
        }
      }
    };
    const down = (e: PointerEvent) => {
      if (e.button) return;
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
      s.drag = true;
      h.classList.add("dr");
      move(qx(e));
      a.run();
      e.preventDefault();
    };
    const pm = (e: PointerEvent) => {
      if (s.drag) move(qx(e));
    };
    const up = () => {
      if (!s.drag) return;
      s.drag = false;
      h.classList.remove("dr");
      const o = P.current;
      let k = Math.round(s.tgt * (s.n - 1));
      if (o.fix) {
        const f = o.fix(k);
        if (f !== k && !o.glide) {
          s.shake = 1;
          sound("deny");
        } else sound("settle");
        k = f;
      } else sound("settle");
      a.to(k, true);
    };
    const key = (e: KeyboardEvent) => {
      const big = Math.max(1, Math.round((s.n - 1) / 10));
      const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: big, PageDown: -big } as Record<string, number>)[e.key];
      let k = s.ci;
      if (d) k = clamp(s.ci + d, 0, s.n - 1);
      else if (e.key === "Home") k = 0;
      else if (e.key === "End") k = s.n - 1;
      else return;
      e.preventDefault();
      s.tgt = k / (s.n - 1);
      sound("tick", s.tgt);
      const o = P.current;
      if (o.fix) {
        const f = o.fix(k);
        if (f !== k) {
          s.shake = 1;
          sound("deny");
        }
        k = f;
      }
      a.to(k, true);
    };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointermove", pm);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    b.addEventListener("keydown", key);
    const ro = new ResizeObserver(() => {
      a.size();
      a.draw();
    });
    ro.observe(b);
    const onResize = () => setTimeout(() => (a.size(), a.draw()), 80);
    addEventListener("resize", onResize);
    return () => {
      b.removeEventListener("pointerdown", down);
      b.removeEventListener("pointermove", pm);
      b.removeEventListener("pointerup", up);
      b.removeEventListener("pointercancel", up);
      b.removeEventListener("lostpointercapture", up);
      b.removeEventListener("keydown", key);
      removeEventListener("resize", onResize);
      ro.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.drag = false;
    };
  }, [sound]);

  // Light/dark: re-read the colours once the new theme applies.
  useEffect(() => {
    const t = setTimeout(() => {
      col.current = readColors(rootEl());
      inst.current!.draw();
    }, 30);
    return () => clearTimeout(t);
  }, [mode, rootEl]);

  const { id, className, n, aria, ends, before } = props;
  return (
    <div ref={host} className={"sld" + (className ? " " + className : "")} id={id}>
      <div className="slh">
        <output ref={vO} className="slv" />
        <span ref={kO} className="slk mono" />
      </div>
      {before}
      <div ref={box} className="slc" tabIndex={0} role="slider" aria-label={aria} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={props.value}>
        <canvas ref={cvs} />
      </div>
      {ends && (
        <div className="sle mono">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </div>
  );
}
