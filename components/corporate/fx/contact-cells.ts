/* Physics + drawing of the "goo" contact cells (call / WhatsApp / e-mail /
   quote buttons that grow a label bubble). One shared spring loop for every
   cell on the page. Ported from the design's engine; markup is rendered by
   ui/ContactCells.tsx, which registers each cell here. */
import { gooMix, gooNeckS, gooRR } from "./goo-geom";
import { clamp } from "../lib/util";

const GCR = 7;
const GCG = 10;

type Cell = {
  el: HTMLElement;
  dir: number;
  down: boolean;
  q: boolean;
  A: HTMLElement;
  b: HTMLElement | null;
  ps: SVGPathElement[];
  gt: SVGGElement;
  gr: SVGLinearGradientElement;
  s: number; v: number; t: number;
  h: number; hv: number; ht: number;
  a: number; av: number;
  e: number; ev: number;
  p: number; pv: number;
  bw?: number; bh?: number; cw?: number; ch?: number; off?: number | null;
  tt?: number;
  dirty?: boolean;
};

const cells: Cell[] = [];
let running = false;
let last = 0;
let raf = 0;
let pv = 0, px = 0, py = 0, pt = 0;
let reduced = false;
let listeners = 0;
let io: IntersectionObserver | null = null;

const hover = () => matchMedia("(hover:hover) and (pointer:fine)").matches;

function onPointerMove(e: PointerEvent) {
  const t = performance.now();
  const dt = Math.max(8, t - pt);
  pv = pv * 0.55 + Math.min(4, Math.hypot(e.clientX - px, e.clientY - py) / dt) * 0.45;
  px = e.clientX;
  py = e.clientY;
  pt = t;
}
function onTouchOutside(e: TouchEvent) {
  let k = false;
  cells.forEach((o) => {
    if ((o.t || o.ht) && !o.el.contains(e.target as Node)) {
      o.t = 0;
      o.ht = 0;
      k = true;
    }
  });
  if (k) kick();
}
let resizeT: ReturnType<typeof setTimeout> | undefined;
function onResize() {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => cells.forEach(size), 80);
}

function attachGlobal() {
  if (listeners++ > 0) return;
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("touchstart", onTouchOutside, { passive: true });
  addEventListener("resize", onResize);
  document.fonts?.ready.then(() => cells.forEach(size));
  io = new IntersectionObserver((es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        const C = cells.find((c) => c.el === e.target);
        if (C) size(C);
      }
    }),
  );
}
function detachGlobal() {
  if (--listeners > 0) return;
  removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("touchstart", onTouchOutside);
  removeEventListener("resize", onResize);
  clearTimeout(resizeT);
  io?.disconnect();
  io = null;
  cancelAnimationFrame(raf);
  running = false;
}

function size(C: Cell) {
  C.bw = C.A.offsetWidth;
  C.bh = C.A.offsetHeight;
  if (!C.bw) return;
  if (C.b) {
    const sp = C.b.firstElementChild as HTMLElement | null;
    C.cw = Math.ceil((sp ? sp.scrollWidth : 0) + 30);
    C.ch = Math.round(Math.min(C.bh * 0.8, 40));
    const b = C.b.style;
    b.width = C.cw + "px";
    b.height = C.ch + "px";
    b.left = b.right = b.top = b.bottom = "";
    if (C.down) {
      const g = (C.el.parentNode as HTMLElement).getBoundingClientRect();
      const c = C.el.getBoundingClientRect();
      let o = (C.bw - C.cw) / 2;
      if (g.width) {
        o = Math.max(o, g.left - c.left);
        o = Math.min(o, Math.max(g.right - c.left - C.cw, (C.bw - C.cw) / 2));
      }
      const vw = document.documentElement.clientWidth;
      const m = 12;
      if (c.left + o + C.cw > vw - m) o = Math.min(o, Math.max(C.bw - C.cw, vw - m - c.left - C.cw));
      if (c.left + o < m) o = Math.max(o, Math.min(0, m - c.left));
      C.off = o;
      b.left = o + "px";
      if (C.dir < 0) b.bottom = C.bh + GCG + "px";
      else b.top = C.bh + GCG + "px";
    } else {
      b.top = (C.bh - C.ch) / 2 + "px";
      if (C.dir < 0) b.right = C.bw + GCG + "px";
      else b.left = C.bw + GCG + "px";
    }
  }
  draw(C);
}

function draw(C: Cell) {
  const bw = C.bw!, bh = C.bh!;
  if (!bw) return;
  const L = C.down ? bh : bw;
  const T = C.down ? bw : bh;
  const sq = C.p;
  const da = C.a;
  const m = clamp(Math.abs(da) * 1.7 + Math.abs(C.v) * 0.1 + Math.abs(C.e) * 1.4);
  const Ah = T * (1 - 0.1 * da) - sq * 2.2 + (C.q ? C.h * 2 : 0);
  const Aw = L * (1 + 0.15 * da) + sq * 1.4 + (C.q ? C.h * 4 : 0);
  const A = { x: C.q ? (L - Aw) / 2 : -sq * 0.7, y: (T - Ah) / 2, w: Aw, h: Ah, r: 0 };
  A.r = GCR + (A.h / 2 - GCR) * m;
  let d = gooRR(A.x, A.y, A.w, A.h, A.r);
  if (C.b) {
    const s = C.s;
    const Fw = C.down ? C.ch! : C.cw!;
    const Fh = C.down ? C.cw! : C.ch!;
    const F = { x: L + GCG, y: C.down && C.off != null ? C.off : (T - Fh) / 2, w: Fw, h: Fh };
    const k = Math.min(Fw, Fh) * 0.55;
    const S0 = { x: L - k * 1.15, y: (T - k) / 2, w: k, h: k };
    if (s > 0.015) {
      const B = gooMix(S0, F, s);
      const e = C.e;
      B.x -= B.w * 0.13 * e;
      B.w *= 1 + 0.13 * e;
      const nh = B.h * (1 - 0.09 * e);
      B.y += (B.h - nh) / 2;
      B.h = nh;
      B.r = GCR * 0.9 + (Math.min(B.w, B.h) / 2 - GCR * 0.9) * m;
      d += gooRR(B.x, B.y, B.w, B.h, B.r);
      const g = B.x - (A.x + A.w);
      const hE = (Math.min(A.h, B.h) / 2) * 0.62;
      const hM = g <= 0 ? hE : Math.max(5.5 * Math.min(1, s * 2.5), hE * Math.pow(Math.max(0, 1 - g / 28), 1.3));
      d += gooNeckS(A, B, T / 2, Math.min(B.y + B.h - hE, Math.max(B.y + hE, T / 2)), hE, Math.min(hE, hM));
      C.gr.setAttribute("x1", (A.x + A.w - 3).toFixed(1));
      C.gr.setAttribute("x2", (B.x + 6).toFixed(1));
      const off = (B.x - F.x).toFixed(1);
      const o = C.dir < 0 ? `${-off}` : off;
      C.b.style.translate = C.down ? `0 ${o}px` : `${o}px 0`;
    } else {
      C.gr.setAttribute("x1", String(L * 3));
      C.gr.setAttribute("x2", String(L * 3 + 1));
    }
    C.b.style.opacity = clamp((s - 0.5) / 0.3).toFixed(3);
    C.b.style.pointerEvents = s > 0.6 ? "auto" : "none";
    C.el.classList.toggle("op", s > 0.6);
  }
  C.el.style.setProperty("--h", clamp(C.h).toFixed(3));
  C.ps.forEach((p) => p.setAttribute("d", d));
  C.gt.setAttribute(
    "transform",
    C.down ? (C.dir < 0 ? `matrix(0,-1,1,0,0,${bh})` : "matrix(0,1,1,0,0,0)") : C.dir < 0 ? `matrix(-1,0,0,1,${bw},0)` : "matrix(1,0,0,1,0,0)",
  );
}

function frame(now: number) {
  running = false;
  const dt = now - last > 120 ? 1 / 60 : Math.max(0.001, Math.min(0.034, (now - last) / 1000));
  last = now;
  let go = false;
  cells.forEach((C) => {
    if (reduced) {
      C.s = C.t;
      C.v = 0;
      C.h = C.ht;
      C.a = C.e = C.p = 0;
    } else {
      C.v += (118 * (C.t - C.s) - 13.5 * C.v) * dt;
      C.s += C.v * dt;
      C.hv += (170 * (C.ht - C.h) - 22 * C.hv) * dt;
      C.h += C.hv * dt;
      const ta = C.q ? 0 : clamp(C.v * 0.13, -1, 1);
      const te = clamp(C.v * 0.1, -1, 1);
      C.av += (210 * (ta - C.a) - 8.5 * C.av) * dt;
      C.a += C.av * dt;
      C.ev += (240 * (te - C.e) - 9 * C.ev) * dt;
      C.e += C.ev * dt;
      C.pv += (260 * (0 - C.p) - 16 * C.pv) * dt;
      C.p += C.pv * dt;
    }
    const mv =
      Math.abs(C.t - C.s) > 0.002 || Math.abs(C.v) > 0.003 || Math.abs(C.ht - C.h) > 0.002 || Math.abs(C.hv) > 0.003 ||
      Math.abs(C.a) > 0.002 || Math.abs(C.av) > 0.004 || Math.abs(C.e) > 0.002 || Math.abs(C.ev) > 0.004 || Math.abs(C.p) > 0.002 || Math.abs(C.pv) > 0.01;
    if (mv || C.dirty) {
      draw(C);
      C.dirty = false;
    }
    if (mv) go = true;
  });
  if (go) kick();
}

export function kick() {
  if (!running) {
    running = true;
    raf = requestAnimationFrame(frame);
  }
}

export type CellOptions = {
  dir: number;
  down: boolean;
  /** Called for the quote cell. */
  onQuote: () => void;
  /** Fresh href for WhatsApp / e-mail (pre-filled with the quote so far). */
  linkFor?: (k: "wa" | "mail") => string;
};

/** Wire one rendered `.gc` cell; returns cleanup. */
export function registerCell(el: HTMLElement, o: CellOptions): () => void {
  attachGlobal();
  const k = el.dataset.k as "call" | "wa" | "mail" | "quote";
  const C: Cell = {
    el,
    dir: o.dir,
    down: o.down,
    q: el.classList.contains("gq"),
    A: el.querySelector<HTMLElement>(".gca")!,
    b: el.querySelector<HTMLElement>(".gcb"),
    ps: [...el.querySelectorAll<SVGPathElement>(".gcs path")],
    gt: el.querySelector<SVGGElement>(".gcs .gct")!,
    gr: el.querySelector<SVGLinearGradientElement>("linearGradient")!,
    s: 0, v: 0, t: 0, h: 0, hv: 0, ht: 0, a: 0, av: 0, e: 0, ev: 0, p: 0, pv: 0,
  };
  cells.push(C);
  const qcell = el.classList.contains("gqc");
  const open = (on: boolean) => {
    if (on && C.down && C.b) size(C);
    if (!C.q) C.t = on ? 1 : 0;
    C.ht = on ? 1 : 0;
    if (on) C.av -= Math.min(2.6, 0.5 + pv * 1.1);
    else C.av += 0.8;
    kick();
  };
  const closeOthers = () =>
    cells.forEach((x) => {
      if (x !== C && x.t) {
        x.t = 0;
        x.ht = 0;
      }
    });
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  el.addEventListener("mouseenter", () => hover() && open(true), sig);
  el.addEventListener("mouseleave", () => hover() && (C.ht || C.t) && open(false), sig);
  el.addEventListener("touchstart", () => (C.tt = performance.now()), { passive: true, signal: ac.signal });
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") C.tt = performance.now();
  }, { passive: true, signal: ac.signal });
  el.addEventListener("focusin", () => performance.now() - (C.tt || -1e9) > 800 && open(true), sig);
  el.addEventListener("focusout", (e) => !el.contains(e.relatedTarget as Node) && open(false), sig);
  el.addEventListener("pointerdown", () => {
    C.pv -= 6;
    kick();
  }, sig);
  if (qcell) C.A.addEventListener("click", () => o.onQuote(), sig);
  else if (k === "quote") {
    C.A.addEventListener("click", () => {
      if (!hover() && C.t < 1) {
        closeOthers();
        open(true);
        return;
      }
      o.onQuote();
    }, sig);
    C.b?.addEventListener("click", () => o.onQuote(), sig);
  } else {
    if (k !== "call" && o.linkFor)
      for (const ev of ["mouseenter", "focusin", "touchstart"] as const)
        el.addEventListener(ev, () => {
          const h = o.linkFor!(k === "wa" ? "wa" : "mail");
          (C.A as HTMLAnchorElement).href = h;
          if (C.b) (C.b as HTMLAnchorElement).href = h;
        }, { passive: true, signal: ac.signal });
    C.A.addEventListener("click", (e) => {
      if (!hover() && C.t < 1) {
        e.preventDefault();
        closeOthers();
        open(true);
      }
    }, sig);
  }
  io?.observe(el);
  size(C);
  return () => {
    ac.abort();
    io?.unobserve(el);
    const i = cells.indexOf(C);
    if (i >= 0) cells.splice(i, 1);
    detachGlobal();
  };
}

/** Change the bubble direction of every cell in a group (ContactCells `dirAt`). */
export function setGroupDir(group: HTMLElement, dir: number) {
  group.dataset.dir = String(dir);
  cells.forEach((C) => {
    if (group.contains(C.el)) {
      C.dir = dir;
      size(C);
    }
  });
  kick();
}

/** Re-measure every cell (after a layout change). */
export function resizeCells() {
  cells.forEach(size);
}
