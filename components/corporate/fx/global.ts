"use client";
/* Site-wide behaviours that are not owned by one section (ported from the
   design's engine): word/label reveals, hover scrambles, tap sounds, clocks and
   the declarative triggers [data-goto] / [data-svi] / [data-quote] / [data-modetoggle]. */
import { useEffect } from "react";
import { useCorp } from "../state/CorpProvider";
import { scrambleText } from "../lib/text";
import { clockFmt, finePointer } from "../lib/util";

const HOVER_SCRAMBLE = ".btn,.hq,#mbtn,#hd .wm .mono,.flt button,.lang button,footer a";
const TAP = ".bc,.wr,.svi,.rli,#cvs figure,#cvd figure,.di,#qm .ch label,.csg figure";

export function useGlobalFx() {
  const corp = useCorp();
  const { rootEl, act, scrollTo, setMenu, toggleMode, sound } = corp;

  // Reveals (.r, .sp → .in) and label scrambles (.lbl, .hud span) — elements present at mount.
  useEffect(() => {
    const root = rootEl();
    if (!root) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    root.querySelectorAll(".r,.sp").forEach((el) => io.observe(el));
    const lio = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            scrambleText(e.target, 1.2);
            lio.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    root.querySelectorAll(".lbl,.hud span").forEach((el) => lio.observe(el));
    return () => {
      io.disconnect();
      lio.disconnect();
    };
  }, [rootEl]);

  // Sections far off-screen get .ofv (pauses their CSS animations).
  useEffect(() => {
    const root = rootEl();
    if (!root) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("ofv", !e.isIntersecting)), { rootMargin: "250px 0px" });
    root.querySelectorAll("main > section, main section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [rootEl]);

  // Clocks (#clk, .clk2): Brussels time every 15s.
  useEffect(() => {
    const root = rootEl();
    if (!root) return;
    const tick = () => root.querySelectorAll<HTMLElement>("#clk,.clk2").forEach((c) => (c.textContent = clockFmt.format(new Date())));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [rootEl]);

  // Hover scramble on buttons and links (fine pointers only).
  useEffect(() => {
    const root = rootEl();
    if (!root || !finePointer() || corp.reducedMotion) return;
    const over = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const b = t?.closest?.(HOVER_SCRAMBLE);
      if (!b || !root.contains(b)) return;
      const from = e.relatedTarget as Node | null;
      if (from && b.contains(from)) return; // mouseenter semantics
      scrambleText(b, 2);
    };
    root.addEventListener("mouseover", over);
    return () => root.removeEventListener("mouseover", over);
  }, [rootEl, corp.reducedMotion]);

  // Tap sound + declarative triggers.
  useEffect(() => {
    const root = rootEl();
    if (!root) return;
    const capture = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest || t.closest(".sld")) return;
      if (t.closest(TAP)) sound("tap");
    };
    const click = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest) return;
      if (t.closest("[data-modetoggle]")) {
        toggleMode();
        return;
      }
      const q = t.closest("[data-quote]");
      if (q) {
        act.openQuote();
        return;
      }
      const g = t.closest<HTMLElement>("[data-goto]");
      if (g) {
        e.preventDefault();
        const id = g.dataset.goto!;
        const run = () => (g.dataset.svi != null ? act.serviceGo(+g.dataset.svi) : scrollTo(id));
        if (root.classList.contains("mo")) {
          setMenu(false);
          setTimeout(run, 250);
        } else run();
      }
    };
    root.addEventListener("click", capture, true);
    root.addEventListener("click", click);
    return () => {
      root.removeEventListener("click", capture, true);
      root.removeEventListener("click", click);
    };
  }, [rootEl, act, scrollTo, setMenu, toggleMode, sound]);

}
