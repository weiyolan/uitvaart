/* Hand-drawn line art of the approach section (#zart): one small scene per
   step, joined by wobbly links, drawn along as you scroll (with a short delay
   so the pen "follows" the reader). Ported from the design's engine.

   The SVG structure (scenes, links, part paths, fx decorations) is rendered by
   sections/approach/LineArt.tsx; this module only measures the layout, sets
   the geometry (transforms, link paths, dash lengths) and animates the dash
   offsets. The part paths come from a cache of pre-roughened paths
   (content/static/line-art.json = the engine's LART0), loaded lazily. */
import { isMob, prefersReducedMotion } from "../lib/util";

/** One cached, pre-roughened part: path, its length and samples [l, x, y]. */
export type LartEntry = { d: string; L: number; s: [number, number, number][] };
export type LartCache = Record<string, LartEntry>;

export type ArtPart = {
  d: string;
  /** Drawn thinner/lighter (background objects). */
  far?: boolean;
  /** Wrapped in <g class="g {g}"> (animated part) with this transform origin. */
  g?: string;
  o?: string;
};

/* ---- scene geometry (600 × 460 design units per scene) ---- */

/** Row of "audience heads" for scene 3 (the event). */
function headRow(x0: number, x1: number, y: number, r: number, dir: 1 | -1) {
  let s = "";
  const step = r * 4.6;
  const n = Math.floor(Math.abs(x1 - x0) / step);
  const f = (v: number) => v.toFixed(1);
  for (let i = 0; i < n; i++) {
    const x = x0 + dir * i * step;
    const c = x + dir * step * 0.5;
    const hy = y - r * 2.7;
    s +=
      `C${f(x + dir * step * 0.12)} ${f(y - r * 1.3)} ${f(c - dir * r * 1.1)} ${f(y - r * 1.35)} ${f(c - dir * r * 0.45)} ${f(hy + r * 0.85)}` +
      `A${r} ${r} 0 1 ${dir > 0 ? 1 : 0} ${f(c + dir * r * 0.45)} ${f(hy + r * 0.85)}` +
      `C${f(c + dir * r * 1.1)} ${f(y - r * 1.35)} ${f(x + dir * step * 0.88)} ${f(y - r * 1.3)} ${f(x + dir * step)} ${y}`;
  }
  return { s, end: x0 + dir * n * step };
}
const r1 = headRow(196, 506, 262, 5, 1);
const r2 = headRow(r1.end + 14, 150, 306, 7, -1);
const r3 = headRow(r2.end - 10, 590, 360, 9.5, 1);

/** The pen strokes of each scene, in drawing order (part j of scene k = cache key "k:j"). */
export const ART_SCENES: ArtPart[][] = [
  // 01 · first contact: speech bubbles, a phone
  [
    { d: "M300 0C297 46 318 96 332 132" },
    { d: "M332 132L330 64Q330 42 352 41L518 38Q541 38 541 61L543 127Q543 149 521 150L384 152L356 188", far: true },
    { d: "M356 188C342 212 304 206 274 184" },
    { d: "M274 184L257 175L151 197L160 425L263 405L257 175M274 184L286 411L263 405" },
    { d: "M263 405L252 381L173 395L166 215L247 199L252 381" },
    { d: "M252 381C246 440 150 452 148 436C146 420 248 424 286 440C300 446 300 452 300 460" },
  ],
  // 02 · quotation: printer, paper plane
  [
    { d: "M300 0C300 82 252 178 240 260" },
    { d: "M240 260L440 258L380 300L180 302L240 260L268 281L320 281" },
    { d: "M320 281L291 282L290 118L298 110L306 118L314 110L322 118L330 110L338 118L346 110L351 116L350 281L320 281", g: "print", o: "320px 281px" },
    { d: "M320 281L372 281L380 300L440 258L441 340L381 381L380 300L381 381L181 382L180 302" },
    { d: "M180 302C148 380 160 424 242 422C302 420 300 440 300 460" },
  ],
  // 03 · the event: screen, speaker, audience
  [
    { d: "M300 0C304 14 330 24 350 30" },
    { d: "M350 30L452 28L451 140L250 142L249 32L350 30", far: true },
    { d: "M350 30L350 170", far: true },
    { d: "M350 170L200 171L160 211L160 227L541 226L540 210L501 170L350 170M160 211L540 210" },
    { d: "M350 170L280 170L276 152" },
    { d: "M276 152L296 136L305 114L299 112L290 131L276 152", g: "arm", o: "276px 152px" },
    { d: "M276 152C277 144 271 142 268 140A11 11 0 1 0 254 140C251 142 246 144 246 152L242 170L236 172L240 207L281 206L284 172L236 172" },
    { d: "M236 172C214 206 182 236 196 262" + r1.s },
    { d: `M${r1.end} 262C${r1.end + 22} 272 ${r1.end + 22} 298 ${r1.end + 14} 306` + r2.s },
    { d: `M${r2.end} 306C${r2.end - 18} 318 ${r2.end - 18} 352 ${r2.end - 10} 360` + r3.s },
    { d: `M${r3.end} 360C${r3.end + 24} 410 330 420 300 460` },
  ],
  // 04 · editing: laptop with sliders
  [
    { d: "M300 0C300 40 262 80 250 90" },
    { d: "M250 90L530 88L501 290L221 291L250 90L272 110" },
    { d: "M272 110L500 109L492 190L264 191L272 110L264 191L330 140L370 170L420 124L492 190" },
    { d: "M492 190C507 197 501 214 486 214L280 214C262 214 262 236 278 236L484 236C500 236 498 258 480 258L258 258L221 291" },
    { d: "M221 291L150 331L431 330L501 290L501 301L431 343L150 343L150 331" },
    { d: "M150 331C170 380 380 362 450 372L486 366L492 370L501 392L458 398L450 372" },
    { d: "M450 372C440 420 312 420 300 460" },
  ],
  // 05 · payment & use: framed print
  [
    { d: "M300 0C302 30 312 62 310 80" },
    { d: "M310 80L430 70L440 330L200 350L190 90L310 80L430 70L446 78L456 334L440 330" },
    { d: "M440 330L418 312L222 326L214 112L410 96L418 312" },
    { d: "M418 312L360 230L320 270L270 206L222 326" },
    { d: "M222 326L200 350L176 446C214 460 300 458 336 448C380 440 452 452 484 440L456 334L484 440" },
    { d: "M484 440C478 466 330 452 316 466C304 478 300 490 302 500C306 524 336 518 330 498C324 478 294 494 300 530" },
  ],
];

/* ---- freehand: roughen a path with smooth value noise ---- */

const NZ = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 4096 }, rnd);
})();
const noise = (t: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  const a = NZ[((i % 4096) + 4096) % 4096];
  const b = NZ[(((i + 1) % 4096) + 4096) % 4096];
  return (a + (b - a) * u) * 2 - 1;
};

type Seg = { e: SVGPathElement; L: number; a: number; o: string; loc?: [number, number, number][]; T?: [number, number, number] };

export type LineArtDom = {
  /** .zB box (the section's layout root). */
  box: HTMLElement;
  /** svg#zart (rendered by LineArt.tsx). */
  svg: SVGSVGElement;
  /** Hidden path used to measure path lengths. */
  probe: SVGPathElement;
  /** Root .corp element (resize observer). */
  root: HTMLElement;
};

export type LineArt = { rebuild: () => void; kick: () => void; dispose: () => void };

/** Starts the line art. `cache` resolves to the pre-roughened parts (lazy JSON). */
export function createLineArt({ box: zb, svg, probe, root }: LineArtDom, cache: Promise<LartCache>, onScroll: (fn: () => void) => () => void): LineArt {
  const RM = prefersReducedMotion();
  let LART: LartCache | null = null;
  let nOff = 0;
  let disposed = false;

  const linkPaths = [...svg.querySelectorAll<SVGPathElement>("g.sc.link > path")];
  const scenes = [...svg.querySelectorAll<SVGGElement>("g.sc:not(.link)")];
  const tip = svg.querySelector<SVGRectElement>("#ztip");

  function freehand(d: string, amp: number, lam: number) {
    probe.setAttribute("d", d);
    const L = probe.getTotalLength();
    if (L < 1) return d;
    const n = Math.max(3, Math.ceil(L / 5));
    const Q: [number, number][] = [];
    const P: [number, number][] = [];
    const o = nOff;
    nOff += L / lam + 3.7;
    for (let i = 0; i <= n; i++) {
      const p = probe.getPointAtLength((L * i) / n);
      Q.push([p.x, p.y]);
    }
    for (let i = 0; i <= n; i++) {
      const l = (L * i) / n;
      const a = Q[Math.max(0, i - 1)];
      const b = Q[Math.min(n, i + 1)];
      let nx = -(b[1] - a[1]);
      let ny = b[0] - a[0];
      const m = Math.hypot(nx, ny) || 1;
      nx /= m;
      ny /= m;
      const e = Math.min(1, l / 18, (L - l) / 18);
      const k = amp * e * (noise(o + l / lam) + 0.35 * noise(o * 1.7 + l / (lam * 0.37)));
      P.push([Q[i][0] + nx * k, Q[i][1] + ny * k]);
    }
    let s = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)];
      const p1 = P[i];
      const p2 = P[i + 1];
      const p3 = P[Math.min(P.length - 1, i + 2)];
      s += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return s;
  }

  let W = 0;
  let H = 0;
  let segs: Seg[] = [];
  let SC: { el: SVGGElement; a: number; end: number; on?: boolean }[] = [];
  let samp: number[][] = [];
  let total = 0;
  let built = false;
  /** Parallax strength. */
  const PK = () => (RM ? 0 : isMob() ? 0.1 : 0.15);
  let Z0 = 0;
  let PT: string | null = null;

  function build() {
    if (disposed || !LART) return;
    const RW = [...zb.querySelectorAll<HTMLElement>(".zr")];
    if (!RW.length) return;
    W = zb.clientWidth;
    H = zb.clientHeight;
    if (!W || !H) return;
    const mob = isMob();
    const zr = zb.getBoundingClientRect();
    Z0 = zr.top + scrollY;
    const K = PK();
    // Card boxes without the rows' scroll transforms.
    const ms = RW.map((r) => {
      const m = r.querySelector<HTMLElement>(".zrm")!;
      const t = m.style.transform;
      m.style.transform = "none";
      return [m, t] as const;
    });
    const CB = RW.map((r) => {
      const a = r.querySelector(".zb1")!.getBoundingClientRect();
      const b = r.querySelector(".zb2")!.getBoundingClientRect();
      return { t: Math.min(a.top, b.top) - zr.top, b: Math.max(a.bottom, b.bottom) - zr.top, l: Math.min(a.left, b.left) - zr.left, r: Math.max(a.right, b.right) - zr.left, a };
    });
    ms.forEach(([m, t]) => (m.style.transform = t));
    const cardH = Math.min(...CB.map((c) => c.a.height));
    const gaps = CB.map((c, k) =>
      k < CB.length - 1 ? CB[k + 1].t - c.b : Math.max(60, Math.min(H - c.b - 20, CB[0] && CB[1] ? CB[1].t - CB[0].b : 120)),
    );
    const gapH = Math.min(...gaps.slice(0, -1).concat(gaps.length < 2 ? [120] : []));
    const sc = Math.max(0.3, Math.min(1, (gapH + cardH * (mob ? 0.35 : 0.5)) / 460, mob ? (W * 0.62) / 600 : 1));
    const bh = 460 * sc;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    segs = [];
    SC = [];
    total = 0;
    nOff = 0;

    const addSeg = (e: SVGPathElement, d: string, L: number, loc?: [number, number, number][]) => {
      e.setAttribute("d", d);
      e.style.strokeDasharray = `${L.toFixed(1)} ${(L + 4).toFixed(1)}`;
      e.style.strokeDashoffset = L.toFixed(1);
      segs.push({ e, L, a: total, o: L.toFixed(1), loc });
      total += L;
    };
    // Cached part (or roughened on the fly if the cache misses it).
    const addPart = (e: SVGPathElement, key: string, d0: string) => {
      let c = LART![key];
      if (!c) {
        const d = freehand(d0, 1.15, 62);
        probe.setAttribute("d", d);
        const L = probe.getTotalLength();
        const n = Math.max(2, Math.ceil(L / 8));
        const sm: [number, number, number][] = [];
        for (let i = 0; i <= n; i++) {
          const q = probe.getPointAtLength((L * i) / n);
          sm.push([+((L * i) / n).toFixed(1), +q.x.toFixed(1), +q.y.toFixed(1)]);
        }
        c = LART![key] = { d, L: +L.toFixed(2), s: sm };
      }
      addSeg(e, c.d, c.L, c.s);
    };
    const addLink = (e: SVGPathElement, d: string) => {
      e.setAttribute("d", d);
      addSeg(e, d, e.getTotalLength());
    };

    const P = ART_SCENES.map((_, k) => {
      const c = CB[Math.min(k, CB.length - 1)];
      const gy = c.b + gaps[Math.min(k, gaps.length - 1)] / 2;
      const cx = mob ? W * (k % 2 ? 0.66 : 0.34) : k % 2 ? c.l + (c.r - c.l) * 0.8 : c.l + (c.r - c.l) * 0.3;
      const cy = gy - K * (H / 2 - gy);
      return { ox: cx - 300 * sc, oy: cy - bh / 2 };
    });
    const y0 = Math.max(0, CB[0].t - 30);
    let prev = [P[0].ox + 300 * sc, y0 - K * (H / 2 - y0)];
    ART_SCENES.forEach((parts, k) => {
      const { ox, oy } = P[k];
      // Link from the previous scene's last stroke to this scene's entry.
      const ent = [ox + 300 * sc, oy];
      const dy = Math.max(60, ent[1] - prev[1]);
      const d = `M${prev[0].toFixed(1)} ${prev[1].toFixed(1)}C${prev[0].toFixed(1)} ${(prev[1] + dy * 0.55).toFixed(1)} ${ent[0].toFixed(1)} ${(ent[1] - dy * 0.55).toFixed(1)} ${ent[0].toFixed(1)} ${ent[1].toFixed(1)}`;
      if (linkPaths[k]) addLink(linkPaths[k], freehand(d, 1.5, 110));
      const g = scenes[k];
      const inner = g?.firstElementChild as SVGGElement | null;
      if (!g || !inner) return;
      inner.style.transform = `translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) scale(${sc.toFixed(4)})`;
      const a0 = total;
      const paths = [...inner.querySelectorAll<SVGPathElement>("path.ln")];
      parts.forEach((p, j) => paths[j] && addPart(paths[j], k + ":" + j, p.d));
      for (const s of segs) if (s.loc && !s.T) s.T = [ox, oy, sc];
      g.style.setProperty("--sw", (1.4 / sc).toFixed(2));
      SC.push({ el: g, a: a0, end: total });
      probe.setAttribute("d", parts[parts.length - 1].d);
      const e = probe.getPointAtLength(probe.getTotalLength());
      prev = [ox + e.x * sc, oy + e.y * sc];
    });
    // Samples [length, y, x, running max y] along the whole drawing.
    samp = [];
    segs.forEach((s) => {
      if (s.loc && s.T) {
        const [ox, oy, k] = s.T;
        s.loc.forEach((r) => samp.push([s.a + r[0], oy + r[2] * k, ox + r[1] * k]));
        return;
      }
      const n = Math.max(2, Math.ceil(s.L / 8));
      for (let i = 0; i <= n; i++) {
        const l = (s.L * i) / n;
        const q = s.e.getPointAtLength(l);
        samp.push([s.a + l, q.y, q.x]);
      }
    });
    let mx = -1e9;
    samp.forEach((r) => {
      mx = Math.max(mx, r[1]);
      r[3] = mx;
    });
    built = true;
    paint(cur, true);
    kick();
  }

  /** Parallax offset of the whole drawing. */
  function par() {
    const T = PK() * (Z0 - scrollY + H / 2 - innerHeight / 2);
    const v = T.toFixed(1);
    if (PT !== v) {
      PT = v;
      svg.style.transform = `translate3d(0,${v}px,0)`;
    }
    return T;
  }
  /** Drawn length the reader has reached (pen head at 62% of the viewport). */
  function target() {
    if (!samp.length) return 0;
    const T = par();
    const head = innerHeight * 0.62 - (Z0 - scrollY) - T;
    if (head < samp[0][3]) return 0;
    let lo = 0;
    let hi = samp.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (samp[m][3] <= head) lo = m;
      else hi = m - 1;
    }
    return samp[lo][0];
  }

  let cur = 0;
  let last = -1;
  const hist: [number, number][] = [];
  let run = false;
  let raf = 0;
  let tl = 0;
  let near = false;
  const DELAY = RM ? 0 : 300;

  function paint(t: number, force?: boolean) {
    if (!force && Math.abs(t - last) < 0.25) return;
    last = t;
    for (const g of segs) {
      const l = Math.max(0, Math.min(g.L, t - g.a));
      const off = (g.L - l).toFixed(1);
      if (g.o !== off) {
        g.o = off;
        g.e.style.strokeDashoffset = off;
      }
    }
    SC.forEach((c) => {
      const on = t >= c.end - 1;
      if (c.on !== on) {
        c.on = on;
        c.el.classList.toggle("live", on);
      }
    });
    if (tip && samp.length) {
      let lo = 0;
      let hi = samp.length - 1;
      while (lo < hi) {
        const m = (lo + hi + 1) >> 1;
        if (samp[m][0] <= t) lo = m;
        else hi = m - 1;
      }
      const p = samp[lo];
      tip.setAttribute("transform", `translate(${p[2].toFixed(1)} ${p[1].toFixed(1)})`);
    }
  }

  function frame(now: number) {
    run = false;
    if (!built || !near) return;
    par();
    const dt = tl ? Math.min(0.05, (now - tl) / 1000) : 1 / 60;
    tl = now;
    const tg = target();
    if (!hist.length || hist[hist.length - 1][1] !== tg) hist.push([now, tg]);
    while (hist.length > 1 && hist[1][0] <= now - DELAY) hist.shift();
    const dl = hist[0][0] <= now - DELAY ? hist[0][1] : cur;
    const gap = dl - cur;
    if (Math.abs(gap) < 0.5) cur = dl;
    else {
      const v = Math.max(gap > 0 ? 820 : 1300, Math.abs(gap) * (gap > 0 ? 4.2 : 6)) * dt;
      cur += Math.sign(gap) * Math.min(Math.abs(gap), v);
    }
    if (RM) cur = tg;
    paint(cur);
    const busy = Math.abs(tg - cur) > 0.5;
    tip?.classList.toggle("on", Math.abs(dl - cur) > 0.5 && cur > 1 && cur < total - 1);
    if (busy || hist.length > 1) {
      run = true;
      raf = requestAnimationFrame(frame);
    } else tl = 0;
  }
  function kick() {
    if (!run && !disposed) {
      run = true;
      raf = requestAnimationFrame(frame);
    }
  }

  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };
  let rt: ReturnType<typeof setTimeout> | undefined;
  const rebuild = () => {
    clearTimeout(rt);
    rt = setTimeout(build, 180);
  };

  const offScroll = onScroll(kick);
  const io = new IntersectionObserver(
    (es) => {
      near = es[0].isIntersecting;
      if (near) kick();
    },
    { rootMargin: "40% 0px" },
  );
  io.observe(zb);
  addEventListener("resize", rebuild);
  // Page layout shifts above the section move its origin.
  const roRoot = new ResizeObserver(() => {
    const t = zb.getBoundingClientRect().top + scrollY;
    if (Math.abs(t - Z0) > 0.5) {
      Z0 = t;
      kick();
    }
  });
  roRoot.observe(root);
  let h0 = 0;
  const roBox = new ResizeObserver(() => {
    const h = zb.clientHeight;
    if (Math.abs(h - h0) > 4) {
      h0 = h;
      rebuild();
    }
  });
  roBox.observe(zb);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => !disposed && rebuild());
  later(build, 1900);
  later(build, 3200);
  cache.then((c) => {
    if (disposed) return;
    // Own copy: cache misses are added to it.
    LART = { ...c };
    rebuild();
  });

  return {
    rebuild,
    kick,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      timers.forEach(clearTimeout);
      offScroll();
      io.disconnect();
      roRoot.disconnect();
      roBox.disconnect();
      removeEventListener("resize", rebuild);
    },
  };
}
