"use client";
/* #pl — the preloader: counts 0→100 over 1.5s, then starts the page (root .go)
   and fades out (.out) before it is removed. Reduced motion: removed at once. */
import { useEffect, useRef, useState } from "react";
import { useCorp } from "../state/CorpProvider";
import { prefersReducedMotion } from "../lib/util";

const T = { line: "Milo Weiler · Corporate & event photography", region: "Brussels · Antwerp · Europe", loading: "Loading the portfolio" };

const DURATION = 1500;
const ease = (t: number) => 1 - Math.pow(1 - t, 2.2);

export function Preloader() {
  const { start } = useCorp();
  const [gone, setGone] = useState(false);
  const pl = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (prefersReducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only preference
      setGone(true);
      start();
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (n: number) => {
      const t = Math.min(1, (n - t0) / DURATION);
      const v = Math.round(ease(t) * 100);
      if (count.current) count.current.textContent = String(v);
      if (bar.current) bar.current.style.width = v + "%";
      if (t < 1) raf = requestAnimationFrame(tick);
      else
        timers.push(
          setTimeout(() => {
            start();
            pl.current?.classList.add("out");
            timers.push(setTimeout(() => setGone(true), 1300));
          }, 220),
        );
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [start]);

  if (gone) return null;
  return (
    <div id="pl" aria-hidden="true" ref={pl}>
      {" "}
      <div className="row mono">
        <span>{T.line}</span>
        <span>{T.region}</span>
      </div>{" "}
      <div />{" "}
      <div>
        {" "}
        <div className="mid">
          <div>
            <span className="mono ld" style={{ color: "var(--dkm)" }}>
              {T.loading}
            </span>
            <div className="pw">Milo Weiler</div>
          </div>
          <div className="pct">
            <span id="plc" ref={count}>
              0
            </span>
            <small>%</small>
          </div>
        </div>{" "}
        <div className="bar">
          <i id="plb" ref={bar} />
        </div>{" "}
      </div>{" "}
    </div>
  );
}
