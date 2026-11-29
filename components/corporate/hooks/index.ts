"use client";
/* Small hooks shared by the corporate sections. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MOB_MAX } from "../lib/util";

/** ≤ 900px viewport (the design's "mobile" breakpoint); false during SSR. */
export function useMob() {
  const [m, setM] = useState(false);
  useLayoutEffect(() => {
    const f = () => setM(innerWidth <= MOB_MAX);
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return m;
}

/** Calls fn once per animation frame while `active` (fn returns false to stop). */
export function useRafLoop(fn: (t: number) => boolean | void, active = true) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (!active) return;
    let id = 0;
    const tick = (t: number) => {
      if (ref.current(t) === false) return;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

/** Adds `cls` to the element the first time it enters the viewport (the design's reveal). */
export function useReveal<T extends Element>(cls = "in", rootMargin = "0px 0px -10% 0px", onIn?: () => void) {
  const ref = useRef<T>(null);
  const cb = useRef(onIn);
  useLayoutEffect(() => {
    cb.current = onIn;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add(cls);
            io.unobserve(e.target);
            cb.current?.();
          }
        }),
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [cls, rootMargin]);
  return ref;
}

/** setInterval that is cleared on unmount. */
export function useInterval(fn: () => void, ms: number | null) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (ms == null) return;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}
