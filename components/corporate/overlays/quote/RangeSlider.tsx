"use client";
/* Two-thumb range slider on a canvas (the design's mkRg). Several sliders can
   show the same range (builder + quote teaser): the range lives in the parent
   (`value`), each view animates towards it. Drag a thumb, drag the bar between
   them to shift the whole range, or switch the range off ("Not sure yet").
   onChange({a,b}) fires live while dragging, with touched on release / keys. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { useCorp } from "../../state/CorpProvider";
import { clamp, prefersReducedMotion } from "../../lib/util";
import { scrambleText } from "../../lib/text";
import { bump, drawKnob, readColors, sizeCanvas, stepThumb, type SlColors, type Thumb } from "./slider-core";
import type { SoundKey } from "../../fx/sound";

export type RangeValue = { a: number; b: number; off: boolean; touched?: boolean };

export type RangeSliderProps = {
  id: string;
  /** Positions of the steps on the track (0–1). */
  pos: number[];
  value: RangeValue;
  aria: string;
  ends: [string, string];
  note: string;
  offLabel: string;
  tick: (k: number) => string;
  /** Read-out of a range. */
  full: (a: number, b: number) => string;
  /** Compact variant (quote teaser). */
  mini?: boolean;
  onChange: (patch: Partial<RangeValue>) => void;
};

type T = Thumb & { ci: number };
type S = { T: [T, T]; drag: null | 0 | 1 | "bar"; act: 0 | 1; raf: number; W: number; fo: number; span: number };

type Refs = {
  P: React.RefObject<RangeSliderProps>;
  host: React.RefObject<HTMLDivElement | null>;
  box: React.RefObject<HTMLDivElement | null>;
  cvs: React.RefObject<HTMLCanvasElement | null>;
  vO: React.RefObject<HTMLOutputElement | null>;
  kO: React.RefObject<HTMLSpanElement | null>;
  xB: React.RefObject<HTMLButtonElement | null>;
  col: React.RefObject<SlColors | null>;
  rootEl: () => Element | null;
};

/** Fractional step index of a track position. */
function rgFi(pos: number[], q: number) {
  if (q <= pos[0]) return 0;
  for (let k = 1; k < pos.length; k++) if (q <= pos[k]) return k - 1 + (q - pos[k - 1]) / Math.max(1e-6, pos[k] - pos[k - 1]);
  return pos.length - 1;
}
/** Track position of a fractional step index. */
function rgPf(pos: number[], f: number) {
  const k = Math.max(0, Math.min(pos.length - 2, Math.floor(f)));
  return pos[k] + (pos[k + 1] - pos[k]) * clamp(f - k);
}
function rgNear(pos: number[], q: number, lo = 0, hi = pos.length - 1) {
  let b = lo;
  let d = 9;
  for (let k = lo; k <= hi; k++) {
    const e = Math.abs(pos[k] - q);
    if (e < d) {
      d = e;
      b = k;
    }
  }
  return b;
}

/** The engine's range closures (rgShow, rgDraw, rgRun) over the component's refs. */
function createRange(init: RangeSliderProps, refs: () => Refs) {
  // Ref objects are stable: the closures read .current only when they run.
  const { P, host, box, cvs, vO, kO, xB, col, rootEl } = refs();
  const H = init.mini ? 70 : 84;
  const th = (i: number): T => ({ ci: i, p: init.pos[i], tgt: init.pos[i], v: 0, bx: init.pos[i], hold: 0 });
  const s: S = { T: [th(init.value.a), th(init.value.b)], drag: null, act: 1, raf: 0, W: 0, fo: 0, span: 0 };
  const ctx = () => cvs.current?.getContext("2d") ?? null;
  const size = () => {
    const c = ctx();
    if (cvs.current && c && box.current) s.W = sizeCanvas(cvs.current, c, box.current, H) || s.W;
  };
  let shown = "";
  const show = () => {
    const o = P.current;
    const off = o.value.off;
    const v = off ? o.offLabel : o.full(s.T[0].ci, s.T[1].ci);
    const el = vO.current as (HTMLOutputElement & { _st?: ReturnType<typeof setInterval> | 0 }) | null;
    if (el && shown !== v) {
      shown = v;
      clearInterval(el._st || undefined);
      el._st = 0;
      el.textContent = v;
      scrambleText(el, 2.6);
    }
    if (kO.current) kO.current.textContent = off ? "" : o.note;
    xB.current?.setAttribute("aria-pressed", String(off));
    xB.current?.classList.toggle("on", off);
    host.current?.classList.toggle("off", off);
    box.current?.setAttribute("aria-valuetext", v);
  };
  const draw = () => {
    const c = ctx();
    if (!c || !box.current) return;
    if (!s.W) size();
    if (!s.W) return;
    const o = P.current;
    const { pos } = o;
    const n = pos.length;
    const W = s.W;
    const C = (col.current ??= readColors(rootEl()));
    const [A, B] = s.T;
    c.clearRect(0, 0, W, H);
    const L = 14;
    const R = W - 14;
    const X = (q: number) => L + q * (R - L);
    const xa = X(A.p);
    const xb = X(B.p);
    const off = o.value.off;
    const dm = off ? 0.35 : 1;
    const near = (x: number) => Math.max(0, 1 - Math.min(Math.abs(x - xa), Math.abs(x - xb)) / 70);
    c.font = `500 11.5px ${C.fm}`;
    c.textBaseline = "middle";
    c.lineCap = "round";
    const lab = (k: number, x: number, y: number, a: number) => {
      const t = o.tick(k);
      if (!t) return;
      const sel = !off && (k === A.ci || k === B.ci);
      c.font = `${sel ? 650 : 500} ${sel ? 12.5 : 11.5}px ${C.fm}`;
      c.globalAlpha = (sel ? 1 : a) * dm;
      c.fillStyle = sel ? C.ac : C.fg;
      c.textAlign = k === 0 ? "left" : k === n - 1 ? "right" : "center";
      c.fillText(t, k === 0 ? Math.max(2, x - 4) : k === n - 1 ? Math.min(W - 2, x + 4) : x, y);
    };
    const y0 = 48;
    const Y = (x: number) => y0 - bump(A, x, X, R - L) - bump(B, x, X, R - L);
    c.beginPath();
    for (let x = L; x <= R; x += 2) {
      const y = Y(x);
      if (x === L) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.strokeStyle = C.fg;
    c.globalAlpha = 0.28 * dm;
    c.lineWidth = 1.5;
    c.stroke();
    if (!off) {
      c.beginPath();
      for (let x = xa; x <= xb; x += 2) {
        const y = Y(x);
        if (x === xa) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineTo(xb, Y(xb));
      c.strokeStyle = C.ac;
      c.globalAlpha = 1;
      c.lineWidth = 2.5;
      c.stroke();
    }
    for (let k = 0; k < n; k++) {
      const x = X(pos[k]);
      const y = Y(x);
      const mj = !!o.tick(k);
      c.beginPath();
      c.moveTo(x, y - 5);
      c.lineTo(x, y - (mj ? 13 : 8));
      c.strokeStyle = C.fg;
      c.globalAlpha = (0.2 + 0.6 * near(x)) * dm;
      c.lineWidth = 1;
      c.stroke();
      if (mj) lab(k, x, y - 21, 0.68 + 0.32 * near(x));
    }
    [A, B].forEach((t) => {
      const xp = X(t.p);
      drawKnob(c, xp, Y(xp) + 3 + (1 - t.hold) * 7, off ? C.fg : C.ac, C.bg, dm);
    });
    c.globalAlpha = 1;
  };
  const step = () => {
    const rm = prefersReducedMotion();
    let go = s.drag !== null;
    s.T.forEach((t, k) => {
      const held = s.drag === "bar" || s.drag === k;
      if (stepThumb(t, held, rm)) go = true;
    });
    return go;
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
  /** Follow the shared range (from another view, a reset or this view's own release). */
  const follow = () => {
    const o = P.current;
    const { a, b } = o.value;
    s.T[0].ci = a;
    s.T[1].ci = b;
    if (s.drag === null) {
      s.T[0].tgt = o.pos[a];
      s.T[1].tgt = o.pos[b];
    }
    show();
    run();
  };
  return { s, size, show, draw, run, follow };
}

export function RangeSlider(props: RangeSliderProps) {
  const { sound, rootEl, mode } = useCorp();
  const P = useRef(props);
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const vO = useRef<HTMLOutputElement>(null);
  const kO = useRef<HTMLSpanElement>(null);
  const xB = useRef<HTMLButtonElement>(null);
  const col = useRef<SlColors | null>(null);
  const inst = useRef<ReturnType<typeof createRange> | null>(null);
  if (inst.current == null) inst.current = createRange(props, () => ({ P, host, box, cvs, vO, kO, xB, col, rootEl }));

  const { a, b, off } = props.value;
  useLayoutEffect(() => {
    P.current = props;
  });
  useLayoutEffect(() => {
    const r = inst.current!;
    r.follow();
    r.draw();
  }, [a, b, off]);

  useEffect(() => {
    const r = inst.current!;
    const s = r.s;
    const bx = box.current!;
    const h = host.current!;
    const cv = cvs.current!;
    const snd = (k: SoundKey, p?: number) => sound(k, p);
    const qx = (e: PointerEvent) => {
      const rc = cv.getBoundingClientRect();
      return clamp((e.clientX - rc.left - 14) / Math.max(1, rc.width - 28));
    };
    const X = (q: number) => 14 + q * (s.W - 28);
    const emit = (na: number, nb: number, patch: Partial<RangeValue> = {}) => P.current.onChange({ a: na, b: nb, ...patch });
    const move = (q: number) => {
      const { pos } = P.current;
      const n = pos.length;
      const T = s.T;
      let na = T[0].ci;
      let nb = T[1].ci;
      if (s.drag === "bar") {
        const f = clamp(rgFi(pos, q) - s.fo, 0, n - 1 - s.span);
        T[0].tgt = rgPf(pos, f);
        T[1].tgt = rgPf(pos, f + s.span);
        na = Math.round(f);
        nb = na + s.span;
      } else if (s.drag === 0) {
        T[0].tgt = clamp(q, pos[0], pos[nb - 1]);
        na = rgNear(pos, T[0].tgt, 0, nb - 1);
      } else {
        T[1].tgt = clamp(q, pos[na + 1], pos[n - 1]);
        nb = rgNear(pos, T[1].tgt, na + 1, n - 1);
      }
      if (na !== T[0].ci || nb !== T[1].ci) {
        snd("tick", s.drag === 0 ? pos[na] : pos[nb]);
        T[0].ci = na;
        T[1].ci = nb;
        r.show();
        emit(na, nb);
      }
    };
    const down = (e: PointerEvent) => {
      if (e.button) return;
      if (P.current.value.off) P.current.onChange({ off: false, touched: true });
      try {
        bx.setPointerCapture(e.pointerId);
      } catch {}
      const q = qx(e);
      const x = X(q);
      const xa = X(s.T[0].p);
      const xb = X(s.T[1].p);
      if (Math.abs(x - xa) <= 16 || Math.abs(x - xb) <= 16) s.drag = Math.abs(x - xa) < Math.abs(x - xb) || (Math.abs(x - xa) === Math.abs(x - xb) && x < xa) ? 0 : 1;
      else if (x > xa && x < xb) {
        s.drag = "bar";
        s.fo = rgFi(P.current.pos, q) - s.T[0].ci;
        s.span = s.T[1].ci - s.T[0].ci;
        h.classList.add("bar");
      } else s.drag = x < xa ? 0 : 1;
      if (s.drag !== "bar") s.act = s.drag;
      h.classList.add("dr");
      move(q);
      r.run();
      e.preventDefault();
    };
    const pm = (e: PointerEvent) => {
      if (s.drag !== null) {
        move(qx(e));
        return;
      }
      const x = X(qx(e));
      const xa = X(s.T[0].p);
      const xb = X(s.T[1].p);
      bx.style.cursor = Math.abs(x - xa) <= 16 || Math.abs(x - xb) <= 16 ? "ew-resize" : x > xa && x < xb ? "grab" : "pointer";
    };
    const up = () => {
      if (s.drag === null) return;
      s.drag = null;
      h.classList.remove("dr", "bar");
      const { pos } = P.current;
      s.T.forEach((t) => (t.tgt = pos[t.ci]));
      snd("settle");
      emit(s.T[0].ci, s.T[1].ci, { touched: true });
      r.run();
    };
    const key = (e: KeyboardEvent) => {
      const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
      if (!d) return;
      e.preventDefault();
      const n = P.current.pos.length;
      let na = s.T[0].ci;
      let nb = s.T[1].ci;
      if (e.shiftKey) {
        if (na + d < 0 || nb + d > n - 1) return;
        na += d;
        nb += d;
      } else if (s.act === 0) na = clamp(na + d, 0, nb - 1);
      else nb = clamp(nb + d, na + 1, n - 1);
      snd("tick", P.current.pos[s.act ? nb : na]);
      emit(na, nb, { touched: true, off: false });
    };
    const toggleOff = () => {
      const off = !P.current.value.off;
      P.current.onChange({ off, touched: true });
      snd(off ? "close" : "open");
    };
    bx.addEventListener("pointerdown", down);
    bx.addEventListener("pointermove", pm);
    bx.addEventListener("pointerup", up);
    bx.addEventListener("pointercancel", up);
    bx.addEventListener("lostpointercapture", up);
    bx.addEventListener("keydown", key);
    const xbtn = xB.current!;
    xbtn.addEventListener("click", toggleOff);
    const ro = new ResizeObserver(() => {
      r.size();
      r.draw();
    });
    ro.observe(bx);
    const onResize = () => setTimeout(() => (r.size(), r.draw()), 80);
    addEventListener("resize", onResize);
    return () => {
      bx.removeEventListener("pointerdown", down);
      bx.removeEventListener("pointermove", pm);
      bx.removeEventListener("pointerup", up);
      bx.removeEventListener("pointercancel", up);
      bx.removeEventListener("lostpointercapture", up);
      bx.removeEventListener("keydown", key);
      xbtn.removeEventListener("click", toggleOff);
      removeEventListener("resize", onResize);
      ro.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.drag = null;
    };
  }, [sound]);

  useEffect(() => {
    const t = setTimeout(() => {
      col.current = readColors(rootEl());
      inst.current!.draw();
    }, 30);
    return () => clearTimeout(t);
  }, [mode, rootEl]);

  const { id, mini, aria, ends, offLabel } = props;
  return (
    <div ref={host} className={"sld rg" + (mini ? " rgm" : "")} id={id}>
      <div className="slh">
        <output ref={vO} className="slv" />
        <span ref={kO} className="slk mono" />
        <button ref={xB} type="button" className="rgx mono" aria-pressed="false">
          {offLabel}
        </button>
      </div>
      <div ref={box} className="slc" tabIndex={0} role="group" aria-label={aria}>
        <canvas ref={cvs} />
      </div>
      <div className="sle mono">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}
