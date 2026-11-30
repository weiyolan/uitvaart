"use client";
/* #mbar — the mobile bottom bar (call + swipe-to-start quote button), plus the
   design's swipe-to-start button (.swg) used here, in the contact cells and in the menu. */
import { useEffect, useRef, useState } from "react";
import { useCorp, useCorpScroll } from "../state/CorpProvider";
import { useQuoteSnapshot } from "../state/quote-bridge";
import { clamp, isMob } from "../lib/util";


/** The small arrow of the .swg knob. */
export function SwipeArrow({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" width={size} height={size}>
      <path d="M1 7h12M8 2l5 5-5 5" />
    </svg>
  );
}

type SwipeProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  /** Knob content (default: the small arrow). */
  knob?: React.ReactNode;
  /** Hint under the label. */
  hint?: string;
};

/** Swipe-to-start button. On phones a plain tap only nudges it; dragging the knob
    past 88% fires a real click (so data-* triggers and onClick run as usual).
    On desktop it is an ordinary button. */
export function SwipeButton({ label, knob, hint: hintProp, className = "swg", onClickCapture, ...rest }: SwipeProps) {
  const swipe = useCorp().content.ui.mobile.swipe;
  const hint = hintProp ?? swipe;
  const ref = useRef<HTMLButtonElement>(null);
  /** Set while the swipe-completed click is dispatched. */
  const ok = useRef(false);

  useEffect(() => {
    const b = ref.current;
    if (!b) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let detach: (() => void) | null = null;
    const start = (e: TouchEvent) => {
      if (!isMob()) return;
      const k = b.querySelector<HTMLElement>(".swk");
      // Same travel as the CSS: track - knob - 2 × 4px inset.
      const W = b.clientWidth - (k?.offsetWidth ?? 0) - 8;
      const x0 = e.touches[0].clientX;
      const y0 = e.touches[0].clientY;
      let p = 0;
      let lock: boolean | null = null;
      b.classList.add("drag");
      b.classList.remove("nudge");
      const move = (ev: TouchEvent) => {
        const dx = ev.touches[0].clientX - x0;
        const dy = ev.touches[0].clientY - y0;
        // Decide once whether this is a horizontal drag or a page scroll.
        if (lock === null && Math.abs(dx) + Math.abs(dy) > 6) lock = Math.abs(dx) > Math.abs(dy);
        if (!lock) return;
        ev.preventDefault();
        p = clamp(dx / W);
        b.style.setProperty("--p", p.toFixed(3));
        b.classList.toggle("near", p > 0.88);
      };
      const up = () => {
        detach?.();
        detach = null;
        b.classList.remove("drag");
        if (p > 0.88) {
          b.style.setProperty("--p", "1");
          b.classList.add("done");
          navigator.vibrate?.(12);
          timers.push(
            setTimeout(() => {
              ok.current = true;
              b.click();
              ok.current = false;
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
      detach?.();
      b.addEventListener("touchmove", move, { passive: false });
      b.addEventListener("touchend", up);
      b.addEventListener("touchcancel", up);
      detach = () => {
        b.removeEventListener("touchmove", move);
        b.removeEventListener("touchend", up);
        b.removeEventListener("touchcancel", up);
      };
    };
    b.addEventListener("touchstart", start, { passive: true });
    return () => {
      b.removeEventListener("touchstart", start);
      detach?.();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <button
      ref={ref}
      className={className}
      aria-label={label}
      onClickCapture={(e) => {
        // A tap on a phone: nudge the knob instead of firing.
        if (isMob() && !ok.current) {
          e.preventDefault();
          e.stopPropagation();
          const b = e.currentTarget;
          b.classList.remove("nudge");
          void b.offsetWidth;
          b.classList.add("nudge");
          return;
        }
        onClickCapture?.(e);
      }}
      {...rest}
    >
      <span className="swf" aria-hidden="true" />
      <span className="swl">{label}</span>
      <span className="swh mono" aria-hidden="true">
        {hint}
      </span>
      <span className="swk" aria-hidden="true">
        {knob ?? <SwipeArrow />}
      </span>
    </button>
  );
}

export function MobileBar() {
  const { content, quote, menuOpen } = useCorp();
  const { trayOn } = useQuoteSnapshot(quote);
  const ct = content.contact;
  // Past the hero and the contact section not yet in view (engine upd()).
  const [inRange, setInRange] = useState(false);
  useCorpScroll(() => {
    const c = document.getElementById("contact");
    const vh = innerHeight;
    const ctTop = c ? c.getBoundingClientRect().top : Infinity;
    setInRange(scrollY > vh * 0.85 && ctTop > vh * 0.72);
  });
  const on = inRange && !trayOn && !menuOpen;

  return (
    <div className={on ? "mbar m17 on" : "mbar m17"} id="mbar">
      <a href={`tel:${ct.tel}`} className="mbc" aria-label={`Call Milo, ${ct.disp}`}>
        <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M4.5 3h3l1.5 4-2 1.3a9 9 0 0 0 4.7 4.7L13 11l4 1.5v3A1.5 1.5 0 0 1 15.5 17 13 13 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z" />
        </svg>
      </a>
      <SwipeButton data-quote="" className="swg" label={content.ui.common.quote} />
    </div>
  );
}
