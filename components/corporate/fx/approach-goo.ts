/* Approach "goo" rows: each step's title card (.zb1) grows a liquid panel
   (.zb2) as it scrolls into view, joined by a neck that snaps when the panel is
   dragged away. Scroll springs (fly-in, grow, exit), drag physics and the SVG
   shape (rounded boxes + neck + droplet tips) are drawn per frame.
   Ported from the design's engine; the markup is rendered by
   sections/Approach.tsx (article.zr > .zrm > svg.zgo + .zb1 + .zb2). */
import { gooMix, gooNeckS, gooRR, gooTip, type Box } from "./goo-geom";
import { clamp, eio as ease, isMob, prefersReducedMotion } from "../lib/util";

type R = { x: number; y: number; w: number; h: number };

type Row = {
  /** .zrm (moves) */
  el: HTMLElement;
  /** article.zr */
  row: HTMLElement;
  /** -1 = flies in from the left. */
  side: number;
  a: HTMLElement;
  b: HTMLElement;
  ps: SVGPathElement[];
  gt: SVGGElement;
  gr: SVGLinearGradientElement;
  ol: SVGPathElement | null;
  // springs: grow (s), fly-in (f), exit (g), squash of A and B (dA, dB), drag offset (j)
  s: number; sv: number;
  f: number; fv: number;
  g: number; gv: number;
  dA: number; dAv: number;
  dB: number; dBv: number;
  jx: number; jy: number; jvx: number; jvy: number;
  drag: { x0: number; y0: number; tx: number; ty: number } | null;
  neck: boolean;
  tip: number;
  tipG: number;
  tension: number;
  ok: boolean;
  // geometry (row-local, rotated to horizontal and un-mirrored)
  A: R; F: R; vert: boolean; mir: boolean; W: number;
  top0: number | null; h0: number;
  Bc: Box | null;
  hv?: boolean;
  // last written values (skip redundant DOM writes)
  _g?: string; _ol?: string; _p?: string; _tf?: string; _tr?: string; _cp?: string; _m?: string; _o?: string; _et?: string; _a?: string; _x?: string; _cs?: string;
};

const R0 = 12;
const RMAX = 34;
const soft = (v: number, L: number) => L * Math.tanh(v / L);

export type ApproachGoo = { remeasure: () => void; dispose: () => void };

export function createApproachGoo(
  box: HTMLElement,
  rootEl: HTMLElement,
  opts: { onScroll: (fn: () => void) => () => void; setGrab: (on: boolean) => void },
): ApproachGoo {
  const RM = prefersReducedMotion();
  const rows = [...box.querySelectorAll<HTMLElement>(".zr")];
  const D: Row[] = rows.map((row) => {
    const zgo = row.querySelector<SVGSVGElement>(".zgo")!;
    return {
      el: row.querySelector<HTMLElement>(".zrm")!,
      row,
      side: -1,
      a: row.querySelector<HTMLElement>(".zb1")!,
      b: row.querySelector<HTMLElement>(".zb2")!,
      ps: [...zgo.querySelectorAll<SVGPathElement>(".zgt path:not(.zol)")],
      gt: zgo.querySelector<SVGGElement>(".zgt")!,
      gr: zgo.querySelector<SVGLinearGradientElement>("linearGradient")!,
      ol: zgo.querySelector<SVGPathElement>(".zol"),
      s: 0, sv: 0, f: 0, fv: 0, g: 0, gv: 0, dA: 0, dAv: 0, dB: 0, dBv: 0,
      jx: 0, jy: 0, jvx: 0, jvy: 0,
      drag: null, neck: true, tip: -1e9, tipG: 0, tension: 0, ok: false,
      A: { x: 0, y: 0, w: 0, h: 0 }, F: { x: 0, y: 0, w: 0, h: 0 }, vert: false, mir: false, W: 0, top0: null, h0: 0, Bc: null,
    };
  });

  const hover = (d: Row, on: boolean) => {
    on = on || !!d.drag;
    if (d.hv === on) return;
    d.hv = on;
    d.row.classList.toggle("zhv", on);
    opts.setGrab(D.some((x) => x.hv));
  };

  /** Measures card A (.zb1) and panel F (.zb2) without the transforms. */
  function geo(d: Row) {
    const sv = d.el.style.transform;
    d.el.style.transform = "none";
    const st = d.b.style.translate;
    d.b.style.translate = "";
    const r = d.el.getBoundingClientRect();
    const a = d.a.getBoundingClientRect();
    const b = d.b.getBoundingClientRect();
    const vert = isMob();
    d.el.style.transform = sv;
    d.b.style.translate = st;
    let A: R = { x: a.left - r.left, y: a.top - r.top, w: a.width, h: a.height };
    let F: R = { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
    if (vert) {
      A = { x: A.y, y: A.x, w: A.h, h: A.w };
      F = { x: F.y, y: F.x, w: F.h, h: F.w };
    }
    const W = vert ? r.height : r.width;
    const mir = F.x < A.x;
    if (mir) {
      A.x = W - A.x - A.w;
      F.x = W - F.x - F.w;
    }
    d.A = A;
    d.F = F;
    d.vert = vert;
    d.mir = mir;
    d.W = W;
    d.ok = a.width > 0;
    d.top0 = r.top + scrollY;
    d.h0 = r.height;
  }

  function draw(d: Row, now: number) {
    if (!d.ok) geo(d);
    if (!d.ok) return;
    const e = ease(clamp(d.s));
    const A0 = d.A;
    const F = d.F;
    const jm = Math.min(1, Math.hypot(d.jx, d.jy) / 60);
    // "Melt" amount: rounder corners while growing / squashed / dragged.
    const m = clamp(Math.sin(Math.PI * clamp(e)) * 1.15 + Math.abs(d.dA) * 1.6 + Math.abs(d.dB) * 1.3 + jm * 0.9);
    const A: Box = { x: A0.x, y: A0.y + A0.h * 0.035 * d.dA, w: A0.w * (1 + 0.07 * d.dA), h: A0.h * (1 - 0.07 * d.dA), r: R0 + (RMAX - R0) * m };
    if (d.neck && e > 0.3) {
      // Card A stretches towards a dragged panel.
      const px = Math.max(0, d.jx);
      const pl = Math.min(1, px / (A0.w * 0.9));
      const sx = A0.w * 0.26 * Math.tanh(px / 90);
      const sy = d.jy * 0.16;
      A.w += sx;
      const th = A0.h * 0.08 * pl;
      A.y += th / 2 + sy;
      A.h -= th;
    }
    let p = gooRR(A.x, A.y, A.w, A.h, A.r);
    const cy = A0.y + Math.min(A0.h, F.h) / 2;
    let tension = 0;
    d.Bc = null;
    if (e > 0.004) {
      // Panel B grows out of A's right edge into F.
      const w0 = Math.min(A0.w, F.w) * 0.4;
      const h0 = Math.min(A0.h, F.h) * 0.44;
      const S0 = { x: A0.x + A0.w - w0 - 10, y: cy - h0 / 2, w: w0, h: h0 };
      const B = gooMix(S0, F, e);
      B.x += d.jx;
      B.y += d.jy;
      const gx = B.x;
      const cb = cy + d.jy;
      B.x -= B.w * 0.08 * d.dB;
      B.w *= 1 + 0.08 * d.dB;
      const nh = B.h * (1 - 0.06 * d.dB);
      B.y += (B.h - nh) / 2;
      B.h = nh;
      B.r = R0 + (RMAX - R0) * m;
      p += gooRR(B.x, B.y, B.w, B.h, B.r);
      d.Bc = { x: B.x, y: B.y, w: B.w, h: B.h, r: Math.min(B.r, B.w / 2, B.h / 2) };
      const g = gx - (A0.x + A0.w);
      const snap = Math.max(18, (F.x - (A0.x + A0.w)) * 0.72);
      const hE = (Math.min(A.h, B.h) / 2) * 0.7;
      const hM = g <= 0 ? hE : hE * Math.pow(Math.max(0, 1 - g / snap), 1.6);
      const neck = hM > 1.1 && Math.abs(d.jy) < hE * 1.6;
      if (d.neck && !neck) {
        // Snap: droplet tips + recoil.
        d.tip = now;
        d.tipG = g;
        d.dAv -= 5.5;
        d.dBv -= 6;
      }
      if (!d.neck && neck) {
        d.dAv += 2.5;
        d.dBv += 1.5;
      }
      d.neck = neck;
      if (neck) {
        if (B.x > A.x + A.w - A.r * 0.5) p += gooNeckS(A, B, cy + (A.y - A0.y) * 0.5, cb, hE, hM);
        tension = g > 0 ? 1 - hM / hE : 0;
      }
      const k = (now - d.tip) / 520;
      if (k >= 0 && k < 1) {
        const L = Math.min(30, d.tipG * 0.34) * Math.pow(1 - k, 2);
        const h = hE * 0.22 * (1 - k);
        p += gooTip(A.x + A.w, cy, L, h, 1) + gooTip(B.x, cb, L, h, -1);
      }
      {
        const x1 = (A.x + A.w - 10).toFixed(1);
        const x2 = Math.max(+x1 + 1, B.x + 2 + B.w * 0.6 * Math.pow(1 - e, 1.4)).toFixed(1);
        if (d._g !== x1 + x2) {
          d._g = x1 + x2;
          d.gr.setAttribute("x1", x1);
          d.gr.setAttribute("x2", x2);
        }
      }
    } else {
      d.neck = true;
      if (d._g !== "off") {
        d._g = "off";
        d.gr.setAttribute("x1", String(d.W * 2));
        d.gr.setAttribute("x2", String(d.W * 2 + 1));
      }
    }
    if (d.ol) {
      const B = d.Bc;
      const op = B && e > 0.9 ? gooRR(B.x - 6, B.y - 6, B.w + 12, B.h + 12, Math.min(B.r || R0, B.w / 2, B.h / 2) + 6) : "";
      if (d._ol !== op) {
        d._ol = op;
        d.ol.setAttribute("d", op);
      }
    }
    d.tension = tension;
    if (d._p !== p) {
      d._p = p;
      d.ps.forEach((q) => q.setAttribute("d", p));
    }
    const W = d.W;
    {
      const tf = d.vert ? (d.mir ? `matrix(0,-1,1,0,0,${W})` : "matrix(0,1,1,0,0,0)") : d.mir ? `matrix(-1,0,0,1,${W},0)` : "matrix(1,0,0,1,0,0)";
      if (d._tf !== tf) {
        d._tf = tf;
        d.gt.setAttribute("transform", tf);
      }
    }
    // The panel's content follows the goo blob and is clipped to it.
    const ox = d.Bc ? d.Bc.x + d.Bc.w / 2 - (F.x + F.w / 2) : 0;
    const oy = d.Bc ? d.Bc.y + d.Bc.h / 2 - (F.y + F.h / 2) : 0;
    const lx = d.mir ? -ox : ox;
    {
      const tr = Math.abs(ox) + Math.abs(oy) < 0.05 ? "" : d.vert ? `${oy.toFixed(1)}px ${lx.toFixed(1)}px` : `${lx.toFixed(1)}px ${oy.toFixed(1)}px`;
      if (d._tr !== tr) {
        d._tr = tr;
        d.b.style.translate = tr;
      }
    }
    if (d.Bc) {
      const B = d.Bc;
      const l = B.x - (F.x + ox);
      const t = B.y - (F.y + oy);
      const r = F.w - (l + B.w);
      const bb = F.h - (t + B.h);
      const f = (v: number) => v.toFixed(1) + "px";
      let T: number, Rr: number, Bm: number, L: number;
      if (d.vert) {
        T = l;
        Bm = r;
        L = t;
        Rr = bb;
        if (d.mir) [T, Bm] = [Bm, T];
      } else {
        L = l;
        Rr = r;
        T = t;
        Bm = bb;
        if (d.mir) [L, Rr] = [Rr, L];
      }
      const cp = `inset(${f(T)} ${f(Rr)} ${f(Bm)} ${f(L)} round ${f(Math.max(0, B.r || R0))})`;
      if (d._cp !== cp) {
        d._cp = cp;
        d.b.style.clipPath = cp;
      }
    } else if (d._cp) {
      d._cp = "";
      d.b.style.clipPath = "";
    }
    {
      const mv = m.toFixed(2);
      const ov = clamp((e - 0.74) / 0.22).toFixed(2);
      if (d._m !== mv) {
        d._m = mv;
        d.row.style.setProperty("--m", mv);
      }
      if (d._o !== ov) {
        d._o = ov;
        d.b.style.setProperty("--o", ov);
      }
    }
    d.el.classList.toggle("dv", e > 0.95);
  }

  /* ---- pointer: grab the panel and pull it (fine pointers) ---- */
  const fineP = matchMedia("(hover:hover) and (pointer:fine)");
  function loc(d: Row, ev: PointerEvent) {
    const r = d.el.getBoundingClientRect();
    const sc = r.width / (d.el.offsetWidth || r.width) || 1;
    let x = (ev.clientX - r.left) / sc;
    let y = (ev.clientY - r.top) / sc;
    if (d.vert) [x, y] = [y, x];
    if (d.mir) x = d.W - x;
    return { x, y };
  }
  const offs: (() => void)[] = [];
  D.forEach((d) => {
    const el = d.el;
    const down = (ev: PointerEvent) => {
      if (!fineP.matches || ev.button !== 0 || !d.Bc) return;
      const q = loc(d, ev);
      const B = d.Bc;
      if (q.x < B.x || q.x > B.x + B.w || q.y < B.y || q.y > B.y + B.h) return;
      ev.preventDefault();
      el.setPointerCapture(ev.pointerId);
      d.drag = { x0: q.x - d.jx, y0: q.y - d.jy, tx: d.jx, ty: d.jy };
      el.classList.add("grabbing");
      kick();
    };
    const move = (ev: PointerEvent) => {
      if (!fineP.matches) return;
      const q = loc(d, ev);
      if (d.drag) {
        const F = d.F;
        // Pulling back towards the card is limited to the gap.
        const back = Math.max(10, (d.Bc ? d.Bc.x : F.x) - d.jx - (d.A.x + d.A.w * 0.82));
        const vx = q.x - d.drag.x0;
        const vy = q.y - d.drag.y0;
        d.drag.tx = vx >= 0 ? soft(vx, F.w) : -soft(-vx, Math.min(F.w, back));
        d.drag.ty = soft(vy, F.h);
        kick();
        return;
      }
      const B = d.Bc;
      const ov = !!B && d.s > 0.9 && q.x >= B.x && q.x <= B.x + B.w && q.y >= B.y && q.y <= B.y + B.h;
      el.classList.toggle("grab", ov);
      hover(d, ov);
    };
    const up = () => {
      if (!d.drag) return;
      d.drag = null;
      el.classList.remove("grabbing");
      hover(d, el.classList.contains("grab"));
      d.dBv += 1.2;
      kick();
    };
    const leave = () => {
      el.classList.remove("grab");
      hover(d, false);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    offs.push(() => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    });
  });

  /* ---- springs ---- */
  let run = false;
  let raf = 0;
  let last = 0;
  let near = true;
  let disposed = false;
  function frame(now: number) {
    run = false;
    const dt = now - last > 120 ? 1 / 60 : Math.min(0.034, (now - last) / 1000);
    last = now;
    const vh = innerHeight;
    const mob = isMob();
    let go = false;
    if (!near) return;
    const sy = scrollY;
    const RS = D.map((d) => {
      if (d.top0 == null) geo(d);
      const t = (d.top0 ?? 0) - sy;
      return { top: t, bottom: t + d.h0, height: d.h0 };
    });
    D.forEach((d, ix) => {
      const r = RS[ix];
      const c = r.top + r.height / 2;
      // Targets from the row centre's place in the viewport.
      const ft = clamp((vh * 1.08 - c) / (vh * 0.36));
      const st = clamp((vh * (mob ? 0.74 : 0.8) - c) / (vh * 0.26));
      const xt = clamp((vh * 0.22 - c) / (vh * 0.5));
      if (RM) {
        d.f = ft;
        d.s = st;
        d.g = xt;
      } else {
        d.fv += (85 * (ft - d.f) - 13 * d.fv) * dt;
        d.f += d.fv * dt;
        d.sv += (62 * (st - d.s) - 11.5 * d.sv) * dt;
        d.s += d.sv * dt;
        d.gv += (85 * (xt - d.g) - 15 * d.gv) * dt;
        d.g += d.gv * dt;
        d.dAv += (110 * ((d.tension || 0) * 0.9 - d.dA) - 12 * d.dAv) * dt;
        d.dA += d.dAv * dt;
        d.dBv += (120 * ((d.tension || 0) * 0.8 - d.dB) - 12.5 * d.dBv) * dt;
        d.dB += d.dBv * dt;
        if (d.drag) {
          d.jvx = ((d.drag.tx - d.jx) / Math.max(dt, 0.008)) * 0.5;
          d.jvy = ((d.drag.ty - d.jy) / Math.max(dt, 0.008)) * 0.5;
          d.jx += (d.drag.tx - d.jx) * 0.55;
          d.jy += (d.drag.ty - d.jy) * 0.55;
        } else {
          d.jvx += (-70 * d.jx - 10 * d.jvx) * dt;
          d.jx += d.jvx * dt;
          d.jvy += (-70 * d.jy - 10 * d.jvy) * dt;
          d.jy += d.jvy * dt;
          if (Math.abs(d.jx) < 0.03 && Math.abs(d.jvx) < 0.05) {
            d.jx = 0;
            d.jvx = 0;
          }
          if (Math.abs(d.jy) < 0.03 && Math.abs(d.jvy) < 0.05) {
            d.jy = 0;
            d.jvy = 0;
          }
        }
      }
      const u = 1 - d.f;
      const sd = mob ? 0 : d.side;
      const tx = sd * u * 80;
      const ty = u * 70 - d.g * 36;
      const rot = sd * u * -3.2;
      const sc = 0.9 + 0.1 * d.f - d.g * 0.05;
      {
        const tf = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        if (d._et !== tf) {
          d._et = tf;
          d.el.style.transform = tf;
          d.el.dataset.ty = ty.toFixed(1);
        }
      }
      {
        const av = clamp(d.f * 1.15 - 0.15).toFixed(2);
        const xv = clamp(d.g).toFixed(2);
        if (d._a !== av) {
          d._a = av;
          d.row.style.setProperty("--a", av);
        }
        if (d._x !== xv) {
          d._x = xv;
          d.row.style.setProperty("--x", xv);
        }
      }
      if (r.bottom > -vh * 0.5 && r.top < vh * 1.5) {
        if (mob) {
          // Mobile: CSS does the growing from --s.
          const e = ease(clamp(d.s));
          const sv = e.toFixed(3);
          const ov = clamp((e - 0.55) / 0.4).toFixed(2);
          if (d._cs !== sv) {
            d._cs = sv;
            d.row.style.setProperty("--s", sv);
          }
          if (d._o !== ov) {
            d._o = ov;
            d.b.style.setProperty("--o", ov);
          }
          d.el.classList.toggle("dv", e > 0.95);
        } else draw(d, now);
      }
      if (
        Math.abs(ft - d.f) > 0.001 ||
        Math.abs(d.fv) > 0.002 ||
        Math.abs(st - d.s) > 0.001 ||
        Math.abs(d.sv) > 0.002 ||
        Math.abs(xt - d.g) > 0.001 ||
        Math.abs(d.dA) > 0.002 ||
        Math.abs(d.dAv) > 0.004 ||
        Math.abs(d.dB) > 0.002 ||
        Math.abs(d.dBv) > 0.004 ||
        now - d.tip < 560 ||
        d.drag ||
        d.jx ||
        d.jy
      )
        go = true;
    });
    if (go) kick();
  }
  function kick() {
    if (!run && !disposed) {
      run = true;
      raf = requestAnimationFrame(frame);
    }
  }

  /** Re-measure every row (layout changed). */
  const remeasure = () => {
    D.forEach((d) => {
      d.ok = false;
      geo(d);
    });
    kick();
  };
  /** Full reset of the drawn state, then re-measure (the engine's _zcm). */
  const resetDrawn = () => {
    D.forEach((d) => {
      d._p = d._tr = d._cp = d._ol = d._cs = d._o = undefined;
      d.b.style.clipPath = "";
      d.b.style.translate = "";
      d.ps.forEach((q) => q.setAttribute("d", ""));
      d.row.style.removeProperty("--s");
    });
    remeasure();
  };

  const io = new IntersectionObserver(
    (es) => {
      near = es[0].isIntersecting;
      kick();
    },
    { rootMargin: "60% 0px" },
  );
  io.observe(box);
  const offScroll = opts.onScroll(kick);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };
  const onResize = () => later(remeasure, 120);
  addEventListener("resize", onResize);
  let rt: ReturnType<typeof setTimeout> | undefined;
  const ro = new ResizeObserver(() => {
    clearTimeout(rt);
    rt = setTimeout(remeasure, 90);
  });
  ro.observe(rootEl);
  ro.observe(box);
  document.fonts?.ready.then(() => !disposed && remeasure());
  later(resetDrawn, 0);
  later(remeasure, 400);
  later(remeasure, 1600);
  kick();

  return {
    remeasure,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      timers.forEach(clearTimeout);
      offs.forEach((f) => f());
      offScroll();
      io.disconnect();
      ro.disconnect();
      removeEventListener("resize", onResize);
      opts.setGrab(false);
    },
  };
}
