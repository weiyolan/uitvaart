"use client";
/* The line that runs on from the last step's dot down to the #quote section
   label (svg.zlx, absolutely positioned in page coordinates on the root),
   drawn as you scroll. Ported from the design's engine. #quote is only read
   (its label's position). */
import { useEffect, type RefObject } from "react";
import { useCorp } from "../../state/CorpProvider";
import { clamp, isMob } from "../../lib/util";

export function useQuoteLink(boxRef: RefObject<HTMLElement | null>, svg: SVGSVGElement | null) {
  const { onScroll } = useCorp();
  useEffect(() => {
    const zb = boxRef.current;
    if (!zb || !svg) return;
    const g = svg.querySelector("g")!;
    const [pt, pf] = [...svg.querySelectorAll<SVGPathElement>("path")];
    const hd = [...svg.querySelectorAll<SVGCircleElement>(".hd")];
    const en = [...svg.querySelectorAll<SVGCircleElement>(".en")];
    let L = 0;
    let key = "";
    let run = false;
    let raf = 0;
    let y0 = 0;
    let y1 = 0;

    /** Path from the last dot to the quote label; false while either is missing. */
    function geo() {
      const dots = zb!.querySelectorAll(".zr .zdot");
      const q = document.getElementById("quote");
      if (!dots.length || !q) return false;
      const d = dots[dots.length - 1].getBoundingClientRect();
      const lb = q.querySelector(".lbl") || q.querySelector("h2");
      if (!lb || !d.width) return false;
      const l = lb.getBoundingClientRect();
      const sy = scrollY;
      const mob = isMob();
      const x0 = d.left + d.width / 2;
      const ys = d.top + d.height / 2 + sy + 10;
      const x1 = mob ? x0 : l.left + 15;
      const ye = l.top + sy - (mob ? 14 : 18);
      const k = `${x0 | 0},${ys | 0},${x1 | 0},${ye | 0}`;
      if (k === key) return true;
      key = k;
      y0 = ys;
      y1 = ye;
      // Down, a rounded turn left along the gap, and down again onto the label.
      const hy = ye - 48;
      const rr = Math.min(44, (hy - ys) / 2, Math.abs(x0 - x1) / 2);
      const dd =
        mob || Math.abs(x0 - x1) < 4
          ? `M${x0} ${ys}V${ye}`
          : `M${x0} ${ys}V${hy - rr}Q${x0} ${hy} ${x0 - rr} ${hy}H${x1 + rr}Q${x1} ${hy} ${x1} ${hy + rr}V${ye}`;
      pt.setAttribute("d", dd);
      pf.setAttribute("d", dd);
      const top = ys - 24;
      svg!.style.top = top + "px";
      svg!.style.height = ye - top + 24 + "px";
      svg!.style.width = document.documentElement.clientWidth + "px";
      g.setAttribute("transform", `translate(0 ${-top})`);
      L = pf.getTotalLength();
      pf.style.strokeDasharray = String(L);
      en.forEach((c) => {
        c.setAttribute("cx", String(x1));
        c.setAttribute("cy", String(ye));
      });
      return true;
    }
    function frame() {
      run = false;
      if (!geo()) return;
      const head = scrollY + innerHeight * (isMob() ? 0.68 : 0.6);
      const p = clamp((head - y0) / Math.max(1, y1 - y0));
      pf.style.strokeDashoffset = (L * (1 - p)).toFixed(1);
      const P = pf.getPointAtLength(L * p);
      hd.forEach((c) => {
        c.setAttribute("cx", P.x.toFixed(1));
        c.setAttribute("cy", P.y.toFixed(1));
        c.style.opacity = p > 0 && p < 1 ? "1" : "0";
      });
      en.forEach((c) => (c.style.opacity = p >= 1 ? "1" : "0"));
      svg!.classList.toggle("zlxd", p >= 1);
    }
    const kick = () => {
      if (!run) {
        run = true;
        raf = requestAnimationFrame(frame);
      }
    };
    let rt: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      key = "";
      clearTimeout(rt);
      rt = setTimeout(kick, 150);
    };
    const offScroll = onScroll(kick);
    addEventListener("resize", onResize);
    // Sections above/below change height (images, fonts, other sections' layout).
    const iv = setInterval(() => {
      key = "";
      kick();
    }, 2500);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      clearInterval(iv);
      offScroll();
      removeEventListener("resize", onResize);
    };
  }, [boxRef, svg, onScroll]);
}
