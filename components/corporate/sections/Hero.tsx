"use client";
/* eslint-disable @next/next/no-img-element */
/* #hero — tabs, the hero photo, the three-line title with its photo highlight
   (letters swap for small photos under the pointer), lead, service shortcuts and
   the call / quote buttons. The bottom bar gets a "liquid glass" cut-out where the
   flying zoom frame (#zf, see Services) passes behind it.
   .zm and --zp on the section are driven by the services zoom (Services.tsx). */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCorp } from "../state/CorpProvider";
import { Arrow } from "../ui/Arrow";
import { clamp, isMob, pad, prefersReducedMotion } from "../lib/util";

const T = {
  tabs: [
    ["Discipline", "Corporate & event photography"],
    ["Based in", "Brussels & Antwerp"],
    ["Working across", "Belgium & Europe"],
    ["Selected clients", "Mastercard · VRT · Lidl"],
  ],
  call: "Plan a call ",
  quote: "Build your quote",
  swipe: "Swipe to start",
  note: "Call or e-mail · or prepare our call in about 2 minutes",
};

/** Photos that appear under the title letters (cycled). */
const HL_IMGS = ["44", "23", "41", "20", "30", "9", "26", "40", "22", "43", "15", "3", "39", "34", "28", "21"].map((k) => `corp-i-${k}`);

/* ---------- title split: words (.hlw) of letters (.hlc) ---------- */

function splitLetters(text: string, start: number): [ReactNode[], number] {
  const out: ReactNode[] = [];
  let n = start;
  text.split(/(\s+)/).forEach((w, wi) => {
    if (!w) return;
    if (/^\s+$/.test(w)) {
      out.push(" ");
      return;
    }
    out.push(
      <span className="hlw" key={wi}>
        {[...w].map((ch) => (
          <span className="hlc" key={n++}>
            {ch}
          </span>
        ))}
      </span>,
    );
  });
  return [out, n];
}

/* ---------- highlight: letters under the pointer become photo tiles ---------- */

type Tile = { s: HTMLElement; t: HTMLElement; on: boolean; cx: number; cy: number };

function useHeroHighlight(heroRef: React.RefObject<HTMLElement | null>, h1Ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hero = heroRef.current;
    const h1 = h1Ref.current;
    if (!hero || !h1) return;
    const letters = [...h1.querySelectorAll<HTMLElement>(".hlc")];
    const tiles = [...h1.querySelectorAll<HTMLElement>(".hil > .hlt")];
    const TL: Tile[] = letters.map((s, i) => ({ s, t: tiles[i], on: false, cx: 0, cy: 0 })).filter((o) => o.t);
    const hp = { x: 0, y: 0, in: false };
    let fs = 80;
    let running = false;
    let raf = 0;
    let alive = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };

    // Measure every letter; tiles sit centred on their letter.
    const lay = () => {
      const hr = h1.getBoundingClientRect();
      fs = parseFloat(getComputedStyle(h1).fontSize) || 80;
      TL.forEach((o) => {
        const r = o.s.getBoundingClientRect();
        const w = Math.max(r.width, fs * 0.5);
        const h = fs * 0.84;
        o.cx = r.left + r.width / 2 - hr.left;
        o.cy = r.top + r.height / 2 - hr.top;
        o.t.style.left = (o.cx - w / 2).toFixed(1) + "px";
        o.t.style.top = (o.cy - h / 2).toFixed(1) + "px";
        o.t.style.width = w.toFixed(1) + "px";
        o.t.style.height = h.toFixed(1) + "px";
      });
    };

    const tick = () => {
      const Rin = fs * 0.6;
      const Rout = fs * 1.25;
      let any = false;
      TL.forEach((o) => {
        const dx = hp.x - o.cx;
        const dy = hp.y - o.cy;
        const d = Math.hypot(dx, dy * 1.15);
        if (hp.in && !o.on && d < Rin) {
          o.on = true;
          o.s.classList.add("off");
          o.t.classList.add("on");
        } else if (o.on && (!hp.in || d > Rout)) {
          o.on = false;
          o.s.classList.remove("off");
          o.t.classList.remove("on");
          o.t.style.transform = "";
          o.t.style.zIndex = "";
        }
        if (o.on) {
          any = true;
          const k = Math.max(0, 1 - d / Rout);
          o.t.style.transform = `translate(${(dx * 0.2 * k).toFixed(1)}px,${(dy * 0.2 * k).toFixed(1)}px) rotate(${((dx / fs) * 5 * k).toFixed(2)}deg) scale(${(1 + 0.1 * k).toFixed(3)})`;
          o.t.style.zIndex = String(10 + Math.round(k * 90));
        }
      });
      if (any || hp.in) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const go = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: MouseEvent) => {
      const r = h1.getBoundingClientRect();
      hp.x = e.clientX - r.left;
      hp.y = e.clientY - r.top;
      hp.in = e.clientY > r.top - fs * 0.4 && e.clientY < r.bottom + fs * 0.4;
      go();
    };
    // Re-measure while the pointer is not over the title (layout may have moved).
    const onMoveCapture = () => {
      if (!hp.in) lay();
    };
    const onLeave = () => {
      hp.in = false;
      go();
    };
    const onTouchMove = (e: TouchEvent) => {
      const p = e.touches[0];
      const r = h1.getBoundingClientRect();
      hp.x = p.clientX - r.left;
      hp.y = p.clientY - r.top;
      hp.in = true;
      go();
    };
    const onTouchEnd = () => {
      hp.in = false;
      go();
    };
    const onResize = () => later(lay, 80);
    const onLoad = () => later(lay, 400);

    hero.addEventListener("mousemove", onMoveCapture, true);
    hero.addEventListener("mousemove", onMove);
    hero.addEventListener("mouseleave", onLeave);
    hero.addEventListener("mouseenter", lay);
    h1.addEventListener("touchmove", onTouchMove, { passive: true });
    h1.addEventListener("touchend", onTouchEnd);
    addEventListener("resize", onResize);
    addEventListener("load", onLoad);
    document.fonts?.ready.then(() => alive && later(lay, 50));
    later(lay, 60);
    later(lay, 2600);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      hero.removeEventListener("mousemove", onMoveCapture, true);
      hero.removeEventListener("mousemove", onMove);
      hero.removeEventListener("mouseleave", onLeave);
      hero.removeEventListener("mouseenter", lay);
      h1.removeEventListener("touchmove", onTouchMove);
      h1.removeEventListener("touchend", onTouchEnd);
      removeEventListener("resize", onResize);
      removeEventListener("load", onLoad);
      TL.forEach((o) => {
        o.s.classList.remove("off");
        o.t.classList.remove("on");
        o.t.style.transform = "";
        o.t.style.zIndex = "";
      });
    };
  }, [heroRef, h1Ref]);
}

/* ---------- liquid glass: the bottom bar over the flying photo ---------- */

type Rect = [number, number, number, number]; // left, top, right, bottom
type Pt = [number, number];

/** Outline loops of the rectangle (0,0,w,h) minus the holes, on the grid the holes span. */
function cut(w: number, h: number, holes: Rect[]): Pt[][] {
  const xs = [0, w];
  const ys = [0, h];
  holes.forEach((r) => {
    xs.push(r[0], r[2]);
    ys.push(r[1], r[3]);
  });
  const snap = (v: number, m: number) => Math.round(Math.min(m, Math.max(0, v)) * 2) / 2;
  const ux = [...new Set(xs.map((v) => snap(v, w)))].sort((a, b) => a - b);
  const uy = [...new Set(ys.map((v) => snap(v, h)))].sort((a, b) => a - b);
  const nx = ux.length - 1;
  const ny = uy.length - 1;
  // Cell (i, j) is filled when it lies outside every hole.
  const filled = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return false;
    const cx = (ux[i] + ux[i + 1]) / 2;
    const cy = (uy[j] + uy[j + 1]) / 2;
    return !holes.some((r) => cx > r[0] && cx < r[2] && cy > r[1] && cy < r[3]);
  };
  const E = new Map<string, [Pt, Pt][]>();
  const add = (a: Pt, b: Pt) => {
    const k = a[0] + "," + a[1];
    let l = E.get(k);
    if (!l) E.set(k, (l = []));
    l.push([a, b]);
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (!filled(i, j)) continue;
      const x0 = ux[i];
      const x1 = ux[i + 1];
      const y0 = uy[j];
      const y1 = uy[j + 1];
      if (!filled(i, j - 1)) add([x0, y0], [x1, y0]);
      if (!filled(i + 1, j)) add([x1, y0], [x1, y1]);
      if (!filled(i, j + 1)) add([x1, y1], [x0, y1]);
      if (!filled(i - 1, j)) add([x0, y1], [x0, y0]);
    }
  const loops: Pt[][] = [];
  for (const [k0, list] of E) {
    while (list.length) {
      let e = list.pop()!;
      const lp: Pt[] = [e[0]];
      let guard = 0;
      while (guard++ < 5000) {
        const nk = e[1][0] + "," + e[1][1];
        if (nk === k0) break;
        const nl = E.get(nk);
        if (!nl || !nl.length) break;
        e = nl.pop()!;
        lp.push(e[0]);
      }
      // Drop collinear points.
      const q = lp.filter((p, i) => {
        const a = lp[(i - 1 + lp.length) % lp.length];
        const b = lp[(i + 1) % lp.length];
        return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
      });
      if (q.length > 2) loops.push(q);
    }
  }
  return loops;
}

/** SVG path of the loops with rounded inner (rv) / outer (rc) corners; the frame corners stay square. */
function toPath(loops: Pt[][], w: number, h: number, rv: number, rc: number) {
  let d = "";
  const corner = (p: Pt) => (p[0] === 0 || p[0] === w) && (p[1] === 0 || p[1] === h);
  loops.forEach((lp) => {
    const n = lp.length;
    for (let i = 0; i < n; i++) {
      const p = lp[(i - 1 + n) % n];
      const v = lp[i];
      const nx = lp[(i + 1) % n];
      const ax = v[0] - p[0];
      const ay = v[1] - p[1];
      const bx = nx[0] - v[0];
      const by = nx[1] - v[1];
      const la = Math.hypot(ax, ay);
      const lb = Math.hypot(bx, by);
      let r = corner(v) ? 0 : ax * by - ay * bx > 0 ? rv : rc;
      r = Math.min(r, la / 2, lb / 2);
      const s = [v[0] - (ax / la) * r, v[1] - (ay / la) * r];
      const e = [v[0] + (bx / lb) * r, v[1] + (by / lb) * r];
      d += (i ? "L" : "M") + s[0].toFixed(1) + " " + s[1].toFixed(1) + (r > 0 ? "Q" + v[0] + " " + v[1] + " " + e[0].toFixed(1) + " " + e[1].toFixed(1) : "");
    }
    d += "Z";
  });
  return d;
}

/** Displacement map (normal map of a rounded rectangle's rim) as a data URL. */
function lgMapImage(w: number, h: number, r: number) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const x = cv.getContext("2d");
  if (!x) return "";
  const im = x.createImageData(w, h);
  const B = Math.min(26, Math.min(w, h) / 2.2);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2;
      const py = j + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      let d: number, nx: number, ny: number;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy) || 1;
        d = l - r;
        nx = (qx / l) * Math.sign(px);
        ny = (qy / l) * Math.sign(py);
      } else if (qx > qy) {
        d = qx - r;
        nx = Math.sign(px);
        ny = 0;
      } else {
        d = qy - r;
        nx = 0;
        ny = Math.sign(py);
      }
      const t = clamp(1 + d / B);
      const m = t * t * (3 - 2 * t);
      const o = (j * w + i) * 4;
      im.data[o] = 128 - nx * m * 127;
      im.data[o + 1] = 128 - ny * m * 127;
      im.data[o + 2] = 128;
      im.data[o + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  return cv.toDataURL();
}

type Absorb = { el: HTMLElement; k: number; o: number; tf?: string; op?: string; ov?: string };

type GlassRefs = {
  hero: React.RefObject<HTMLElement | null>;
  hb: React.RefObject<HTMLDivElement | null>;
  gl: React.RefObject<HTMLDivElement | null>;
  lead: React.RefObject<HTMLParagraphElement | null>;
  hsv: React.RefObject<HTMLUListElement | null>;
  hacts: React.RefObject<HTMLDivElement | null>;
  lgs: React.RefObject<SVGSVGElement | null>;
};

/** Glass pieces (`.rkgl > i`) the bottom bar needs; grows on demand. */
function useLiquidGlass(refs: GlassRefs, pieces: number, setPieces: (n: number) => void) {
  const kickRef = useRef<() => void>(() => {});
  const piecesRef = useRef(pieces);
  useLayoutEffect(() => {
    piecesRef.current = pieces;
    kickRef.current();
  }, [pieces]);

  useEffect(() => {
    const hero = refs.hero.current;
    const hb = refs.hb.current;
    const gl = refs.gl.current;
    const lead = refs.lead.current;
    const lgs = refs.lgs.current;
    if (!hero || !hb || !gl || !lgs) return;
    const RM = prefersReducedMotion();
    const AB: Absorb[] = [refs.hsv.current, refs.hacts.current].filter((e): e is HTMLUListElement | HTMLDivElement => !!e).map((el) => ({ el, k: 0, o: 0 }));
    const GR = 14;
    const maps = new Map<string, string>();
    const S = { m: 0, on: false };
    let run = false;
    let raf = 0;

    const lgMap = (w: number, h: number, r: number) => {
      const k = w + "x" + h + "x" + r;
      const hit = maps.get(k);
      if (hit) return hit;
      const u = lgMapImage(w, h, r);
      if (maps.size > 40) maps.delete(maps.keys().next().value!);
      maps.set(k, u);
      return u;
    };
    const lgFilter = (n: number, w: number, h: number, r: number) => {
      const f = lgs.querySelector(`#lgf${n}`);
      const im = f?.firstElementChild;
      if (!im) return "none";
      const u = lgMap(w, h, r);
      if (im.getAttribute("href") !== u) {
        im.setAttribute("href", u);
        im.setAttribute("width", String(w));
        im.setAttribute("height", String(h));
      }
      return `url(#lgf${n})`;
    };

    // Glass pieces over the holes: a copy of the zoom photo, refracted at the rim.
    const rkGlass = (zf: HTMLElement, rects: Rect[], b?: DOMRect, m = 0, R = 14) => {
      const hr = hb.getBoundingClientRect();
      const im = zf.querySelector<HTMLImageElement>("img.z0") || zf.querySelector<HTMLImageElement>("img");
      const src = im ? im.currentSrc || im.src : "";
      if (gl.children.length < rects.length && piecesRef.current < rects.length) setPieces(rects.length);
      const busy = AB.some((a) => a.k > 0.002 || a.k < -0.002);
      [...gl.children].forEach((node, k) => {
        const p = node as HTMLElement;
        const r = rects[k];
        if (!r || !src || !b) {
          p.style.display = "none";
          return;
        }
        p.style.display = "";
        const W = Math.round(r[2] - r[0]);
        const H = Math.round(r[3] - r[1]);
        const rr = Math.min(R, W / 2, H / 2);
        p.style.cssText = `left:${(r[0] - hr.left).toFixed(1)}px;top:${(r[1] - hr.top).toFixed(1)}px;width:${W}px;height:${H}px;border-radius:${rr.toFixed(1)}px;opacity:${Math.min(1, m * 1.2).toFixed(3)}`;
        p.style.filter = !busy && W > 40 && H > 40 && !RM ? lgFilter(k, W, H, Math.round(rr)) : "none";
        const g = p.firstElementChild as HTMLImageElement | null;
        if (!g) return;
        if (g.getAttribute("src") !== src) g.setAttribute("src", src);
        g.style.cssText = `left:${(b.left - r[0]).toFixed(1)}px;top:${(b.top - r[1]).toFixed(1)}px;width:${b.width.toFixed(1)}px;height:${b.height.toFixed(1)}px`;
      });
    };

    // Solid blocks of the bar the photo must flow around (the lead text).
    const rocks = (padding: number): Rect[] => {
      if (!lead) return [];
      const r = lead.getBoundingClientRect();
      if (!r.width || r.height < 1) return [];
      return [[r.left - padding, r.top - padding, r.right + padding, r.bottom + padding]];
    };

    // Shortcuts + buttons fade up and away as the photo rises into them.
    const absorb = () => {
      if (isMob()) {
        AB.forEach((a) => {
          a.k = 0;
          a.tf = a.op = a.ov = undefined;
          a.el.style.transform = "";
          a.el.style.removeProperty("--fo");
          a.el.style.removeProperty("--ab");
          a.el.style.removeProperty("--ov");
          a.el.style.pointerEvents = "";
        });
        return false;
      }
      const zf = document.getElementById("zf");
      const srcEl = zf && zf.classList.contains("mv") ? zf : document.getElementById("himg");
      const pic = srcEl ? srcEl.getBoundingClientRect() : null;
      let go = false;
      const slot = AB.length ? AB[0].el.parentElement : null;
      const sr = slot ? slot.getBoundingClientRect() : null;
      AB.forEach((a, i) => {
        const H0 = a.el.offsetHeight || 1;
        const D = Math.max(110, Math.min(170, H0 * 0.95));
        const top = sr && slot ? sr.top + (a.el.offsetTop - slot.offsetTop) : 0;
        const ok = !!pic && pic.height > 0;
        const ov = ok ? clamp((pic.bottom - top) / (H0 * 0.7)) : 0;
        let tg = ok ? clamp(((pic.top + 28 - top) / D) * 1.3 - i * 0.3) : 0;
        if (RM) tg = tg > 0.5 ? 1 : 0;
        a.k += (tg - a.k) * (Math.abs(tg - a.k) < 0.004 ? 1 : 0.38);
        if (Math.abs(tg - a.k) > 0.002) go = true;
        a.o += (ov - a.o) * (Math.abs(ov - a.o) < 0.004 ? 1 : 0.38);
        if (Math.abs(ov - a.o) > 0.002) go = true;
        const k = a.k;
        const e = k * k * (3 - 2 * k);
        const o = a.o;
        const eo = o * o * (3 - 2 * o);
        const y = -22 * e;
        const sc = (0.985 + 0.015 * eo) * (1 - 0.035 * e);
        const tf = k < 0.002 && o > 0.998 ? "" : `translate3d(0,${y.toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
        if (a.tf !== tf) {
          a.tf = tf;
          a.el.style.transform = tf;
        }
        const op = (1 - e).toFixed(3);
        if (a.op !== op) {
          a.op = op;
          a.el.style.setProperty("--fo", op);
        }
        const ov2 = eo.toFixed(3);
        if (a.ov !== ov2) {
          a.ov = ov2;
          a.el.style.setProperty("--ov", ov2);
        }
        a.el.style.setProperty("--ab", "0");
        a.el.style.pointerEvents = k > 0.5 ? "none" : "";
      });
      return go;
    };

    // Cut the bar's solid blocks out of the zoom photo (clip-path) and lay glass over the holes.
    const apply = (zf: HTMLElement) => {
      const kids = [...zf.children] as HTMLElement[];
      const b = zf.getBoundingClientRect();
      if (!b.width || isMob()) {
        kids.forEach((k) => (k.style.clipPath = ""));
        rkGlass(zf, []);
        return false;
      }
      const hit = rocks(14).filter((r) => r[2] > b.left && r[0] < b.right && r[3] > b.top && r[1] < b.bottom);
      S.m += ((hit.length ? 1 : 0) - S.m) * 0.14;
      const live = S.m > 0.004 || hit.length > 0;
      if (!hit.length && S.m < 0.004) {
        if (S.on) {
          kids.forEach((k) => (k.style.clipPath = ""));
          rkGlass(zf, []);
          S.on = false;
        }
        return false;
      }
      const sx = b.width / (zf.offsetWidth || b.width) || 1;
      const sy = b.height / (zf.offsetHeight || b.height) || 1;
      const w = b.width / sx;
      const h = b.height / sy;
      const holes = hit
        .map((r): Rect => {
          const sh = (1 - S.m) * Math.min(r[2] - r[0], r[3] - r[1]) * 0.5;
          return [(r[0] + sh - b.left) / sx, (r[1] + sh - b.top) / sy, (r[2] - sh - b.left) / sx, (r[3] - sh - b.top) / sy];
        })
        .filter((q) => q[2] > q[0] + 0.5 && q[3] > q[1] + 0.5);
      rkGlass(
        zf,
        holes.map((q): Rect => [Math.max(0, q[0]) * sx + b.left, Math.max(0, q[1]) * sy + b.top, Math.min(w, q[2]) * sx + b.left, Math.min(h, q[3]) * sy + b.top]),
        b,
        S.m,
        GR,
      );
      const d = holes.length ? toPath(cut(w, h, holes), w, h, GR, GR) : "";
      kids.forEach((k) => (k.style.clipPath = d ? `path('${d}')` : ""));
      S.on = true;
      return live;
    };

    const frame = () => {
      run = false;
      if (hero.getBoundingClientRect().bottom < -200) return;
      let go = absorb();
      const zf = document.getElementById("zf");
      if (zf) {
        if (zf.classList.contains("mv")) go = apply(zf) || go;
        else apply(zf);
      }
      if (go) kick();
    };
    const kick = () => {
      if (!run) {
        run = true;
        raf = requestAnimationFrame(frame);
      }
    };
    kickRef.current = kick;
    addEventListener("scroll", kick, { passive: true });
    addEventListener("mousemove", kick, { passive: true });
    addEventListener("resize", kick);
    return () => {
      kickRef.current = () => {};
      cancelAnimationFrame(raf);
      removeEventListener("scroll", kick);
      removeEventListener("mousemove", kick);
      removeEventListener("resize", kick);
    };
  }, [refs.hero, refs.hb, refs.gl, refs.lead, refs.hsv, refs.hacts, refs.lgs, setPieces]);
}

/* ---------- swipe-to-start button (mobile): a tap only nudges, a swipe opens the quote ---------- */

function useSwipeGo(ref: React.RefObject<HTMLButtonElement | null>) {
  useEffect(() => {
    const b = ref.current;
    if (!b) return;
    let pass = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    const onClick = (e: MouseEvent) => {
      if (!isMob() || pass) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      b.classList.remove("nudge");
      void b.offsetWidth;
      b.classList.add("nudge");
    };
    let detach: (() => void) | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (!isMob()) return;
      const k = b.querySelector<HTMLElement>(".swk");
      if (!k) return;
      const W = b.clientWidth - k.offsetWidth - 8;
      const x0 = e.touches[0].clientX;
      const y0 = e.touches[0].clientY;
      let p = 0;
      let lock: boolean | null = null;
      b.classList.add("drag");
      b.classList.remove("nudge");
      const mv = (ev: TouchEvent) => {
        const dx = ev.touches[0].clientX - x0;
        const dy = ev.touches[0].clientY - y0;
        if (lock === null && Math.abs(dx) + Math.abs(dy) > 6) lock = Math.abs(dx) > Math.abs(dy);
        if (!lock) return;
        ev.preventDefault();
        p = clamp(dx / W);
        b.style.setProperty("--p", p.toFixed(3));
        b.classList.toggle("near", p > 0.88);
      };
      const up = () => {
        detach?.();
        b.classList.remove("drag");
        if (p > 0.88) {
          b.style.setProperty("--p", "1");
          b.classList.add("done");
          navigator.vibrate?.(12);
          later(() => {
            pass = true;
            b.click();
            pass = false;
            later(() => {
              b.classList.remove("done", "near");
              b.style.setProperty("--p", "0");
            }, 700);
          }, 260);
        } else {
          b.style.setProperty("--p", "0");
          b.classList.remove("near");
        }
      };
      detach?.();
      b.addEventListener("touchmove", mv, { passive: false });
      b.addEventListener("touchend", up);
      b.addEventListener("touchcancel", up);
      detach = () => {
        b.removeEventListener("touchmove", mv);
        b.removeEventListener("touchend", up);
        b.removeEventListener("touchcancel", up);
        detach = null;
      };
    };
    b.addEventListener("click", onClick, true);
    b.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => {
      detach?.();
      timers.forEach(clearTimeout);
      b.removeEventListener("click", onClick, true);
      b.removeEventListener("touchstart", onTouchStart);
    };
  }, [ref]);
}

/** Toggles .ofv on a section while it is far off screen (pauses its CSS animations). */
export function useOffView(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("ofv", !e.isIntersecting)), { rootMargin: "250px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

/* ---------- component ---------- */

export function Hero() {
  const { content, img, act } = useCorp();
  const { hero, services } = content;
  const heroRef = useRef<HTMLElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const hbRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const hsvRef = useRef<HTMLUListElement>(null);
  const hactsRef = useRef<HTMLDivElement>(null);
  const lgsRef = useRef<SVGSVGElement>(null);
  const swRef = useRef<HTMLButtonElement>(null);
  const [pieces, setPieces] = useState(0);
  const [glassRefs] = useState<GlassRefs>(() => ({ hero: heroRef, hb: hbRef, gl: glRef, lead: leadRef, hsv: hsvRef, hacts: hactsRef, lgs: lgsRef }));

  useHeroHighlight(heroRef, h1Ref);
  useLiquidGlass(glassRefs, pieces, setPieces);
  useSwipeGo(swRef);
  useOffView(heroRef);

  // Title: line 1 in <em>, lines 2–3 in .bw; every letter gets a photo tile.
  const [l1, n1] = splitLetters(hero.lines[0], 0);
  const [l2, n2] = splitLetters(hero.lines[1], n1);
  const [l3, nAll] = splitLetters(hero.lines[2], n2);
  // Photos missing from the library are skipped (the cycle continues with the next one).
  const hlSrc = HL_IMGS.map((id) => img.src(id, 400)).filter(Boolean);

  return (
    <section className="hero wrap" id="hero" data-hv="head" ref={heroRef}>
      {" "}
      <div className="htab mono fi">
        {" "}
        {T.tabs.map(([k, v]) => (
          <Fragment key={k}>
            <div>
              {k}
              <b>{v}</b>
            </div>{" "}
          </Fragment>
        ))}
      </div>{" "}
      <div className="hmain">
        {" "}
        <figure className="himg" id="himg">
          <img data-img={hero.img} alt={hero.alt} data-m={img.meta(hero.img) || undefined} decoding="async" src={img.src(hero.img) || undefined} />
          <figcaption className="cap mono">
            <span>{hero.caption[0]}</span>
            <span>{hero.caption[1]}</span>
          </figcaption>
        </figure>{" "}
        <h1 className="h1" ref={h1Ref}>
          <span className="ln">
            <span>
              <em>{l1}</em>
            </span>
          </span>
          <span className="ln">
            <span>
              <span className="bw">{l2}</span>
            </span>
          </span>
          <span className="ln">
            <span>
              <span className="bw">{l3}</span>
            </span>
          </span>
          <div className="hil" aria-hidden="true">
            {Array.from({ length: nAll }, (_, i) => (
              <i className="hlt" key={i}>
                <img alt="" decoding="async" src={hlSrc.length ? hlSrc[i % hlSrc.length] : undefined} />
              </i>
            ))}
          </div>
        </h1>{" "}
      </div>{" "}
      <div className="hbot rkh" ref={hbRef}>
        <div className="rkgl" aria-hidden="true" ref={glRef}>
          {Array.from({ length: pieces }, (_, i) => (
            <i key={i}>
              <img alt="" />
              <b />
            </i>
          ))}
        </div>{" "}
        <p className="lead fi" ref={leadRef}>
          {hero.lead}
        </p>{" "}
        <div className="hcd">
          <ul className="hsv fi" ref={hsvRef}>
            {" "}
            {services.map((s, i) => (
              <Fragment key={i}>
                <li>
                  <a href="#services" data-goto="services" data-svi={i}>
                    <span className="mono">{pad(i + 1)}</span>
                    {s.title}
                  </a>
                </li>{" "}
              </Fragment>
            ))}
          </ul>
          <div className="hacts fi" ref={hactsRef}>
            <button
              className="btn"
              data-contact=""
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                act.contactSheet();
              }}
            >
              {T.call}
              <Arrow />
            </button>
            <button className="btn ghost swg" data-quote="" aria-label={T.quote} ref={swRef}>
              <span className="swf" aria-hidden="true" />
              <span className="swl">{T.quote}</span>
              <span className="swh mono" aria-hidden="true">
                {T.swipe}
              </span>
              <span className="swk" aria-hidden="true">
                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                  <path d="M1 7h12M8 2l5 5-5 5" />
                </svg>
              </span>
            </button>
            <span className="hnote mono">{T.note}</span>
          </div>
        </div>{" "}{" "}
      </div>{" "}
      {/* Displacement filters for the glass pieces (feImage maps set per frame). */}
      <svg aria-hidden="true" ref={lgsRef} style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
        {Array.from({ length: pieces }, (_, n) => (
          <filter key={n} id={`lgf${n}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage x="0" y="0" preserveAspectRatio="none" result="m" />
            <feDisplacementMap in="SourceGraphic" in2="m" scale="34" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        ))}
      </svg>
    </section>
  );
}
