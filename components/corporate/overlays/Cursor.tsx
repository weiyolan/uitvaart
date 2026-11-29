"use client";
/* #cxr + #cx — the custom cursor (fine pointers, no reduced motion; root .cxon).
   #cx follows the mouse; over small interactive elements the ring #cxr snaps
   around them (root .cxh, "lock" sound) and #cx parks at their top-right corner.
   Labels come from data-c (scrambled in), camera captions from [data-m].
   The follow loop also eases the root --mx / --my vars (-1…1) used by parallax. */
import { useEffect, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { scrambleText } from "../lib/text";
import { finePointer, prefersReducedMotion } from "../lib/util";

/** Elements that keep the plain cursor (they have their own hover states). */
const SNAPX = ".wr,.svi,.di,#cvs figure,#cvd figure,.bc,.fi2 button,label,.rli,.gca,.gcb,.zb1,.zb2,.cic,.hct,.mtg,.hq";

export function Cursor() {
  const { rootEl, flag, sound, mouse } = useCorp();
  const cx = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cxe = cx.current,
      cxr = ring.current,
      root = rootEl();
    if (!cxe || !cxr || !root) return;
    const lab = cxe.querySelector<HTMLElement>(".lab")!,
      met = cxe.querySelector<HTMLElement>(".met")!,
      svg = cxr.querySelector("svg")!,
      rect = cxr.querySelector("rect")!;
    const FINE = finePointer();
    const m = {
      get x() {
        return mouse.current.x;
      },
      get y() {
        return mouse.current.y;
      },
    };
    let qx = m.x,
      qy = m.y,
      vmx = 0,
      vmy = 0,
      snapT = 0,
      idle = 0,
      running = false,
      raf = 0,
      lastT = "",
      lastX = "",
      lastY = "";
    let snapEl: Element | null = null;

    const snapTo = (el: Element | null) => {
      if (el === snapEl) return;
      snapEl = el;
      cxr.classList.remove("on");
      flag("cxh", !!el);
      if (!el) {
        cxe.classList.remove("snap");
        snapT = performance.now();
        return;
      }
      sound("lock");
      cxe.classList.add("snap");
      const r = el.getBoundingClientRect(),
        br = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
        pd = 6;
      const w = r.width + pd * 2,
        h = r.height + pd * 2,
        rx = br >= r.height / 2 - 1 ? h / 2 : Math.min(h / 2, br + pd);
      cxr.style.width = w + "px";
      cxr.style.height = h + "px";
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      rect.setAttribute("width", String(w - 2));
      rect.setAttribute("height", String(h - 2));
      rect.setAttribute("rx", String(Math.max(0, rx - 1)));
      void cxr.offsetWidth;
      cxr.classList.add("on");
    };

    // Follow loop; sleeps after 20 still frames, woken by mouse / scroll.
    const loop = (n: number) => {
      const mx = m.x,
        my = m.y;
      const pq = qx + qy;
      if (snapEl) {
        const r = snapEl.getBoundingClientRect();
        if (!r.width) snapTo(null);
        else {
          const ccx = r.left + r.width / 2,
            ccy = r.top + r.height / 2;
          const tx = r.right + 6 + (mx - ccx) * 0.04,
            ty = r.top - 6 + (my - ccy) * 0.06;
          cxr.style.transform = `translate3d(${(r.left - 6).toFixed(1)}px,${(r.top - 6).toFixed(1)}px,0)`;
          qx += (tx - qx) * 0.32;
          qy += (ty - qy) * 0.32;
        }
      } else if (n - snapT < 220) {
        qx += (mx - qx) * 0.5;
        qy += (my - qy) * 0.5;
      } else {
        qx = mx;
        qy = my;
      }
      const t3 = `translate3d(${qx.toFixed(1)}px,${qy.toFixed(1)}px,0)`;
      if (t3 !== lastT) {
        lastT = t3;
        cxe.style.transform = t3;
      }
      vmx += ((mx / innerWidth - 0.5) * 2 - vmx) * 0.05;
      vmy += ((my / innerHeight - 0.5) * 2 - vmy) * 0.05;
      const nx = vmx.toFixed(3),
        ny = vmy.toFixed(3);
      if (nx !== lastX) {
        lastX = nx;
        root.style.setProperty("--mx", nx);
      }
      if (ny !== lastY) {
        lastY = ny;
        root.style.setProperty("--my", ny);
      }
      const still =
        Math.abs(qx + qy - pq) < 0.05 && Math.abs(vmx - (mx / innerWidth - 0.5) * 2) < 0.002 && Math.abs(vmy - (my / innerHeight - 0.5) * 2) < 0.002;
      idle = still ? idle + 1 : 0;
      if (FINE && idle < 20) raf = requestAnimationFrame(loop);
      else running = false;
    };
    const wake = () => {
      idle = 0;
      if (!running && FINE) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };
    // One frame always (places #cx), like the design.
    running = true;
    loop(0);

    const wakeEv = ["mousemove", "mouseover", "scroll", "wheel"] as const;
    wakeEv.forEach((e) => addEventListener(e, wake, { passive: true }));
    const vis = () => cxe.classList.add("vis");
    addEventListener("mousemove", vis, { passive: true });

    const offs: (() => void)[] = [];
    if (FINE && !prefersReducedMotion()) {
      flag("cxon", true);
      const leave = () => {
        cxe.classList.remove("vis");
        snapTo(null);
      };
      const over = (e: MouseEvent) => {
        const t = e.target;
        if (!(t instanceof Element)) return;
        const inp = t.closest("input:not([type=radio]):not([type=checkbox]),textarea,select,[contenteditable]");
        const c = inp ? null : t.closest<HTMLElement>("a,button,label,summary,[data-c],.wr,.svi");
        const mEl = t.closest<HTMLElement>("[data-m]");
        cxe.classList.toggle("txt", !!inp);
        cxe.classList.toggle("act", !!c);
        let sn: Element | null = null;
        if (c && !c.matches(SNAPX) && !c.closest(".mbar")) {
          const r = c.getBoundingClientRect();
          if (r.width <= 480 && r.height <= 120) sn = c;
        }
        snapTo(sn);
        const l = c ? c.dataset.c || "" : "";
        if (lab.textContent !== l) {
          lab.textContent = l;
          if (l) scrambleText(lab, 2);
        }
        cxe.classList.toggle("hl", !!l);
        const mm = mEl?.dataset.m;
        cxe.classList.toggle("mt", !!mm);
        if (mm) {
          // Two caption lines, one span each.
          met.replaceChildren(
            ...mm.split("|").map((x) => {
              const s = document.createElement("span");
              s.textContent = x;
              return s;
            }),
          );
        }
      };
      const scroll = () => {
        if (!snapEl) return;
        const r = snapEl.getBoundingClientRect();
        if (m.x < r.left || m.x > r.right || m.y < r.top || m.y > r.bottom) snapTo(null);
      };
      document.addEventListener("mouseleave", leave);
      document.addEventListener("mouseover", over);
      addEventListener("scroll", scroll, { passive: true });
      offs.push(() => {
        flag("cxon", false);
        flag("cxh", false);
        document.removeEventListener("mouseleave", leave);
        document.removeEventListener("mouseover", over);
        removeEventListener("scroll", scroll);
      });
    }
    return () => {
      cancelAnimationFrame(raf);
      wakeEv.forEach((e) => removeEventListener(e, wake));
      removeEventListener("mousemove", vis);
      offs.forEach((f) => f());
    };
  }, [rootEl, flag, sound, mouse]);

  return (
    <>
      <div id="cxr" aria-hidden="true" ref={ring}>
        <svg>
          <rect x="1" y="1" pathLength="1" />
        </svg>
      </div>
      <div id="cx" aria-hidden="true" ref={cx}>
        <i className="sq" />
        <span className="lab" />
        <span className="met mono" />
      </div>
    </>
  );
}
