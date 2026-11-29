"use client";
/* "Swipe to start" button (the design's .swg): on mobile a tap only nudges it,
   the arrow knob has to be dragged to the end; on desktop it is a plain button.
   Classes (drag / near / done / nudge) and --p are imperative (per touch move). */
import { useEffect, useRef } from "react";
import { clamp, isMob } from "../../lib/util";

type Props = { className?: string; label: string; hint?: string; onGo: () => void; arrow?: number };

export function SwipeStart({ className = "swg", label, hint = "Swipe to start", onGo, arrow = 15 }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const go = useRef(onGo);
  useEffect(() => {
    go.current = onGo;
  });
  useEffect(() => {
    const b = ref.current!;
    let ok = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const click = (e: MouseEvent) => {
      if (isMob() && !ok) {
        e.preventDefault();
        e.stopImmediatePropagation();
        b.classList.remove("nudge");
        void b.offsetWidth;
        b.classList.add("nudge");
        return;
      }
      go.current();
    };
    const start = (e: TouchEvent) => {
      if (!isMob()) return;
      const k = b.querySelector<HTMLElement>(".swk")!;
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
        b.removeEventListener("touchmove", mv);
        b.removeEventListener("touchend", up);
        b.removeEventListener("touchcancel", up);
        b.classList.remove("drag");
        if (p > 0.88) {
          b.style.setProperty("--p", "1");
          b.classList.add("done");
          navigator.vibrate?.(12);
          timers.push(
            setTimeout(() => {
              ok = true;
              b.click();
              ok = false;
              timers.push(
                setTimeout(() => {
                  b.classList.remove("done", "near");
                  b.style.setProperty("--p", "0");
                }, 700),
              );
            }, 260),
          );
        } else {
          b.style.setProperty("--p", "0");
          b.classList.remove("near");
        }
      };
      b.addEventListener("touchmove", mv, { passive: false });
      b.addEventListener("touchend", up);
      b.addEventListener("touchcancel", up);
    };
    b.addEventListener("click", click);
    b.addEventListener("touchstart", start, { passive: true });
    return () => {
      b.removeEventListener("click", click);
      b.removeEventListener("touchstart", start);
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <button ref={ref} type="button" className={className} aria-label={label}>
      <span className="swf" aria-hidden="true" />
      <span className="swl">{label}</span>
      <span className="swh mono" aria-hidden="true">
        {hint}
      </span>
      <span className="swk" aria-hidden="true">
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" width={arrow} height={arrow}>
          <path d="M1 7h12M8 2l5 5-5 5" />
        </svg>
      </span>
    </button>
  );
}
