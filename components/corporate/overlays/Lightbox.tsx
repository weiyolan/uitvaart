"use client";
/* eslint-disable @next/next/no-img-element */
/* #lb — full-screen viewer for a case's photos (opened from the case overlay
   with act.openLightbox). Arrows / thumbnails browse; double-click or double-tap
   zooms to 2.5×, pinch zooms, drag pans when zoomed, a horizontal swipe browses
   when not zoomed. Escape / the backdrop closes. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCorp, useCorpAction } from "../state/CorpProvider";
import { clamp, p4 } from "../lib/util";


type Zoom = { s: number; x: number; y: number };
type Touch2 = { clientX: number; clientY: number };
type Gesture =
  | { m: "pinch"; d0: number; s0: number; c: [number, number]; x0: number; y0: number }
  | { m: "pan"; x: number; y: number; x0: number; y0: number }
  | { m: "swipe"; x: number; y: number; x0: number; y0: number; t0: number; dx?: number };

const dist = (a: Touch2, b: Touch2) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
const mid = (a: Touch2, b: Touch2): [number, number] => [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2];

export function Lightbox() {
  const { content, img } = useCorp();
  const T = { close: content.ui.common.close, ...content.ui.lightbox };
  const lbRef = useRef<HTMLDivElement>(null);
  const figRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [ci, setCi] = useState(-1);
  const [k, setK] = useState(0);
  const onRef = useRef(false);
  const ciRef = useRef(-1);
  const kRef = useRef(0);
  const lz = useRef<Zoom>({ s: 1, x: 0, y: 0 });
  const swapT = useRef<ReturnType<typeof setTimeout>>(undefined);

  const c = ci >= 0 ? content.cases[ci] : undefined;
  const imgs = c?.imgs ?? [];
  const n = imgs.length;

  /* ----- zoom helpers (imperative: they run on every touch move) ----- */
  const apply = (anim: boolean) => {
    const i = imgRef.current;
    if (!i) return;
    const z = lz.current;
    i.style.transition = anim ? "transform .35s var(--eo),opacity .45s" : "none";
    i.style.transform = `translate3d(${z.x}px,${z.y}px,0) scale(${z.s})`;
    lbRef.current?.classList.toggle("zm", z.s > 1.01);
  };
  const reset = () => {
    lz.current = { s: 1, x: 0, y: 0 };
    const i = imgRef.current;
    if (i) {
      i.style.transform = "";
      i.style.transition = "";
    }
    lbRef.current?.classList.remove("zm");
  };
  const clampPan = () => {
    const f = figRef.current;
    const i = imgRef.current;
    if (!f || !i) return;
    const z = lz.current;
    const r = f.getBoundingClientRect();
    const w = i.offsetWidth * z.s;
    const h = i.offsetHeight * z.s;
    const mx = Math.max(0, (w - r.width) / 2);
    const my = Math.max(0, (h - r.height) / 2);
    z.x = clamp(z.x, -mx, mx);
    z.y = clamp(z.y, -my, my);
  };
  /** Zoom to scale ns keeping the point (cx, cy) in place. */
  const zoomAt = (cx: number, cy: number, ns: number) => {
    const i = imgRef.current;
    if (!i) return;
    const z = lz.current;
    const r = i.getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2);
    const oy = cy - (r.top + r.height / 2);
    const q = ns / z.s;
    z.x = z.x - ox * (q - 1);
    z.y = z.y - oy * (q - 1);
    z.s = ns;
    if (ns <= 1.01) lz.current = { s: 1, x: 0, y: 0 };
    clampPan();
  };

  /** Show photo j of the open case (fades the old one out first). */
  const go = (j: number, caseIdx = ciRef.current) => {
    const cs = content.cases[caseIdx];
    const i = imgRef.current;
    if (!cs || !cs.imgs.length || !i) return;
    reset();
    const len = cs.imgs.length;
    const kk = ((j % len) + len) % len;
    kRef.current = kk;
    setK(kk);
    const id = cs.imgs[kk];
    i.classList.remove("in");
    clearTimeout(swapT.current);
    swapT.current = setTimeout(
      () => {
        i.src = img.src(id);
        const m = img.meta(id);
        if (m) i.dataset.m = m;
        else delete i.dataset.m;
        requestAnimationFrame(() => i.classList.add("in"));
      },
      lbRef.current?.classList.contains("on") && i.getAttribute("src") ? 160 : 0,
    );
  };

  const close = () => {
    onRef.current = false;
    setOn(false);
    lbRef.current?.classList.remove("on");
    reset();
  };

  useCorpAction("openLightbox", (caseIdx: number, j: number) => {
    const cs = content.cases[caseIdx];
    if (!cs || !cs.imgs.length) return;
    ciRef.current = caseIdx;
    setCi(caseIdx);
    lbRef.current?.classList.add("on");
    go(j, caseIdx);
    onRef.current = true;
    setOn(true);
  });

  // Keep the current thumbnail in view.
  useLayoutEffect(() => {
    if (!on) return;
    const a = thumbsRef.current?.children[k] as HTMLElement | undefined;
    a?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [k, ci, on]);

  useEffect(() => () => clearTimeout(swapT.current), []);

  // Gestures, mouse pan, keys.
  useEffect(() => {
    const lb = lbRef.current;
    const f = figRef.current;
    const i = imgRef.current;
    if (!lb || !f || !i) return;
    let g: Gesture | null = null;
    let moved = false;
    let lastTap = 0;
    let md: { x: number; y: number; x0: number; y0: number } | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const z = () => lz.current;

    const touchStart = (e: TouchEvent) => {
      const t = e.touches;
      moved = false;
      if (t.length === 2) g = { m: "pinch", d0: dist(t[0], t[1]), s0: z().s, c: mid(t[0], t[1]), x0: z().x, y0: z().y };
      else if (t.length === 1) {
        const now = Date.now();
        if (now - lastTap < 300) {
          // Double tap: zoom in / out.
          zoomAt(t[0].clientX, t[0].clientY, z().s > 1.01 ? 1 : 2.5);
          apply(true);
          lastTap = 0;
          g = null;
          moved = true;
          e.preventDefault();
          return;
        }
        lastTap = now;
        const base = { x: t[0].clientX, y: t[0].clientY, x0: z().x, y0: z().y };
        g = z().s > 1.01 ? { m: "pan", ...base } : { m: "swipe", ...base, t0: now };
      }
    };
    const touchMove = (e: TouchEvent) => {
      if (!g) return;
      e.preventDefault();
      const t = e.touches;
      if (g.m === "pinch" && t.length === 2) {
        const ns = clamp((g.s0 * dist(t[0], t[1])) / g.d0, 1, 4);
        const c = mid(t[0], t[1]);
        lz.current = { s: g.s0, x: g.x0 + (c[0] - g.c[0]), y: g.y0 + (c[1] - g.c[1]) };
        zoomAt(c[0], c[1], ns);
        apply(false);
        moved = true;
      } else if (g.m === "pan" && t.length === 1) {
        z().x = g.x0 + t[0].clientX - g.x;
        z().y = g.y0 + t[0].clientY - g.y;
        clampPan();
        apply(false);
        moved = true;
      } else if (g.m === "swipe" && t.length === 1) {
        const dx = t[0].clientX - g.x;
        if (Math.abs(dx) > 6) moved = true;
        i.style.transition = "none";
        i.style.transform = `translate3d(${dx}px,0,0)`;
        i.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / 600));
        g.dx = dx;
      }
    };
    const touchEnd = (e: TouchEvent) => {
      if (!g) return;
      if (g.m === "swipe") {
        const dx = g.dx || 0;
        const v = Math.abs(dx) / Math.max(1, Date.now() - g.t0);
        i.style.opacity = "";
        if (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && v > 0.45)) {
          const dir = dx < 0 ? 1 : -1;
          i.style.transition = "transform .22s var(--eo),opacity .22s";
          i.style.transform = `translate3d(${-dir * innerWidth * 0.6}px,0,0)`;
          i.style.opacity = "0";
          const id = setTimeout(() => {
            timers.delete(id);
            reset();
            i.style.opacity = "";
            go(kRef.current + dir);
          }, 200);
          timers.add(id);
        } else {
          i.style.transition = "transform .3s var(--eo)";
          i.style.transform = "";
        }
      } else if (g.m === "pinch" && e.touches.length === 1) {
        g = { m: "pan", x: e.touches[0].clientX, y: e.touches[0].clientY, x0: z().x, y0: z().y };
        return;
      }
      if (z().s < 1.02 && g.m !== "swipe") reset();
      if (!e.touches.length) g = null;
    };
    const dbl = (e: MouseEvent) => {
      if (e.target !== i) return;
      zoomAt(e.clientX, e.clientY, z().s > 1.01 ? 1 : 2.5);
      apply(true);
    };
    const mouseDown = (e: MouseEvent) => {
      if (z().s <= 1.01) return;
      e.preventDefault();
      md = { x: e.clientX, y: e.clientY, x0: z().x, y0: z().y };
    };
    const mouseMove = (e: MouseEvent) => {
      if (!md) return;
      z().x = md.x0 + e.clientX - md.x;
      z().y = md.y0 + e.clientY - md.y;
      clampPan();
      apply(false);
      moved = true;
    };
    const mouseUp = () => {
      md = null;
    };
    // Backdrop / empty figure area closes (not right after a drag).
    const click = (e: MouseEvent) => {
      if (moved) {
        moved = false;
        return;
      }
      const t = e.target as HTMLElement;
      if (t === lb || t.tagName === "FIGURE") close();
    };
    // Captured on window so the case overlay underneath does not also react.
    const key = (e: KeyboardEvent) => {
      if (!onRef.current) return;
      if (e.key === "ArrowRight") go(kRef.current + 1);
      else if (e.key === "ArrowLeft") go(kRef.current - 1);
      else if (e.key === "Escape") close();
      else return;
      e.stopImmediatePropagation();
    };

    f.addEventListener("touchstart", touchStart, { passive: false });
    f.addEventListener("touchmove", touchMove, { passive: false });
    f.addEventListener("touchend", touchEnd, { passive: true });
    f.addEventListener("dblclick", dbl);
    i.addEventListener("mousedown", mouseDown);
    addEventListener("mousemove", mouseMove);
    addEventListener("mouseup", mouseUp);
    lb.addEventListener("click", click);
    addEventListener("keydown", key, true);
    return () => {
      timers.forEach(clearTimeout);
      f.removeEventListener("touchstart", touchStart);
      f.removeEventListener("touchmove", touchMove);
      f.removeEventListener("touchend", touchEnd);
      f.removeEventListener("dblclick", dbl);
      i.removeEventListener("mousedown", mouseDown);
      removeEventListener("mousemove", mouseMove);
      removeEventListener("mouseup", mouseUp);
      lb.removeEventListener("click", click);
      removeEventListener("keydown", key, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const id = imgs[k];
  const cm = id ? content.camera[id] : undefined;
  return (
    <div id="lb" aria-hidden={!on} ref={lbRef}>
      <div className="lbt mono">
        <span id="lbk">{c ? `${c.client} · ${c.title}` : null}</span>
        <span id="lbn">{c ? `${p4(k + 1)} / ${p4(n)}` : null}</span>
        <button id="lbx" onClick={close}>
          {T.close}
        </button>
      </div>
      <button className="lbp" id="lbp" aria-label={T.prev} data-c="Prev" onClick={() => go(kRef.current - 1)}>
        ←
      </button>
      <figure ref={figRef} style={{ touchAction: "none" }}>
        <img id="lbi" alt="" ref={imgRef} />
      </figure>
      <button className="lbn" id="lbnx" aria-label={T.next} data-c="Next" onClick={() => go(kRef.current + 1)}>
        →
      </button>
      <div className="lbm mono" id="lbm">
        {id ? (
          <>
            <span>{`${p4(k + 1)} / ${p4(n)}`}</span>
            {img
              .meta(id)
              .split("|")
              .map((x, j) => (
                <span key={j}>{x}</span>
              ))}
            {cm?.dt ? <span>{cm.dt.split("-").reverse().join(".")}</span> : null}
          </>
        ) : null}
      </div>
      <div className="lbs" id="lbs" ref={thumbsRef}>
        {imgs.map((im, j) => (
          <button key={j} data-j={j} className={j === k ? "on" : undefined} onClick={() => go(j)}>
            <img src={img.src(im, 400) || undefined} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}
