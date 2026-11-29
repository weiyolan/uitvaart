"use client";
/* Approach rail (wide screens ≥ 1181px):
   - the CTA (.zcta) glides along the rail, staying near the viewport centre;
   - the section's content width (--w05 on .wrap) is matched to the quote
     section's grid below it (#quote .q14m → .q14r; read only).
   Both re-measure the goo rows and the line art afterwards (layout moved).
   Ported from the design's engine. */
import { useEffect, type RefObject } from "react";
import { useCorp } from "../../state/CorpProvider";
import { prefersReducedMotion } from "../../lib/util";

type Refs = {
  wrap: RefObject<HTMLElement | null>;
  rail: RefObject<HTMLElement | null>;
  cta: RefObject<HTMLElement | null>;
};

export function useRail({ wrap, rail, cta }: Refs, relayout: () => void) {
  const { onScroll, rootEl } = useCorp();

  // CTA follow.
  useEffect(() => {
    const c = cta.current;
    const r = rail.current;
    const root = rootEl();
    if (!c || !r || !root) return;
    const RM = prefersReducedMotion();
    const wide = matchMedia("(min-width:1181px)");
    let b0 = 0;
    let rb = 0;
    let ch = 0;
    let cur = 0;
    let run = false;
    let raf = 0;
    let tl = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const meas = () => {
      c.style.transform = "";
      cur = 0;
      const cr = c.getBoundingClientRect();
      const rr = r.getBoundingClientRect();
      b0 = cr.top + scrollY;
      ch = cr.height;
      rb = rr.bottom + scrollY;
      kick();
    };
    function frame(now: number) {
      run = false;
      if (!wide.matches) {
        if (c!.style.transform) c!.style.transform = "";
        return;
      }
      const tg = Math.max(0, Math.min(rb - b0 - ch, scrollY + innerHeight * 0.5 - ch * 0.5 - b0));
      const dt = tl ? Math.min(0.05, (now - tl) / 1000) : 1 / 60;
      tl = now;
      if (RM) cur = tg;
      else cur += (tg - cur) * (1 - Math.exp(-dt * 5.5));
      if (Math.abs(tg - cur) < 0.3) cur = tg;
      c!.style.transform = `translate3d(0,${cur.toFixed(1)}px,0)`;
      if (cur !== tg) {
        run = true;
        raf = requestAnimationFrame(frame);
      } else tl = 0;
    }
    function kick() {
      if (!run) {
        run = true;
        raf = requestAnimationFrame(frame);
      }
    }
    const offScroll = onScroll(kick);
    const onResize = () => later(meas, 140);
    addEventListener("resize", onResize);
    const ro = new ResizeObserver(() => later(meas, 60));
    ro.observe(root);
    let alive = true;
    document.fonts?.ready.then(() => alive && meas());
    later(meas, 600);
    later(meas, 2000);
    later(relayout, 300);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      offScroll();
      ro.disconnect();
      removeEventListener("resize", onResize);
    };
  }, [cta, rail, rootEl, onScroll, relayout]);

  // --w05: same content width as the quote section's grid.
  useEffect(() => {
    const zw = wrap.current;
    if (!zw) return;
    const wide = matchMedia("(min-width:1181px)");
    const fit = () => {
      const q = document.querySelector("#quote .q14");
      const qm = q?.querySelector(".q14m");
      const qr = q?.querySelector(".q14r");
      if (!qm || !qr) return;
      if (!wide.matches) {
        zw.style.removeProperty("--w05");
        return;
      }
      const a = qm.getBoundingClientRect();
      const b = qr.getBoundingClientRect();
      const w = Math.round(b.right - a.left);
      if (w > 0) zw.style.setProperty("--w05", w + "px");
    };
    let tm: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    const go = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        fit();
        relayout();
      }, 120);
    };
    addEventListener("resize", go);
    document.fonts?.ready.then(() => alive && go());
    go();
    const t2 = setTimeout(go, 900);
    return () => {
      alive = false;
      clearTimeout(tm);
      clearTimeout(t2);
      removeEventListener("resize", go);
    };
  }, [wrap, relayout]);
}
