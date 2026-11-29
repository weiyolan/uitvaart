/* Approach timeline: the vertical line (.zln) fills as you scroll, the step
   dots light up (.zr.in), and the step under the reading line becomes active
   (.on, earlier steps .pa, the active one opens its panel .deep after a beat).
   Ported from the design's engine. */
import { clamp, isMob, prefersReducedMotion } from "../lib/util";

export type ApproachTimeline = { reset: () => void; dispose: () => void };

export function createApproachTimeline(
  section: HTMLElement,
  box: HTMLElement,
  rootEl: HTMLElement,
  opts: { onScroll: (fn: () => void) => () => void; onStep: () => void },
): ApproachTimeline {
  const RM = prefersReducedMotion();
  const tl = box.querySelector<HTMLElement>(".ztl")!;
  const rows = [...box.querySelectorAll<HTMLElement>(".zr")];
  const ln = tl.querySelector<HTMLElement>(".zln")!;
  const fill = ln.querySelector<HTMLElement>("s")!;
  const head = ln.querySelector<HTMLElement>("b")!;
  const N = rows.length - 1;
  let dots: number[] = [];
  /** Smoothed progress: 0 = first dot, k = dot k (can run −1 … N + .5). */
  let Ps: number | null = null;
  let act = -1;
  let deepT: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let raf = 0;
  let disposed = false;

  /** Dot centres relative to the timeline; sizes the line between first and last dot. */
  function measure() {
    const t = tl.getBoundingClientRect().top;
    dots = rows.map((r) => {
      const d = r.querySelector(".zdot")!.getBoundingClientRect();
      return d.top + d.height / 2 - t;
    });
    ln.style.top = dots[0] + "px";
    ln.style.height = dots[N] - dots[0] + "px";
  }
  /** Raw progress: where the reading line (60% / 68% of the viewport) is between the dots. */
  function prog(vh: number) {
    if (!dots.length) measure();
    const t = tlT - scrollY;
    const h = vh * (isMob() ? 0.68 : 0.6) - t;
    if (h < dots[0]) return Math.max(-1, (h - dots[0]) / (dots[1] - dots[0]));
    for (let k = 1; k <= N; k++) if (h < dots[k]) return k - 1 + (h - dots[k - 1]) / (dots[k] - dots[k - 1]);
    return Math.min(N + 0.5, N + (h - dots[N]) / (dots[N] - dots[N - 1]));
  }
  function draw(P: number) {
    const y =
      P < 0
        ? dots[0] + P * (dots[1] - dots[0])
        : P >= N
          ? dots[N]
          : (() => {
              const k = Math.floor(P);
              return dots[k] + (dots[k + 1] - dots[k]) * (P - k);
            })();
    const f = clamp((y - dots[0]) / Math.max(1, dots[N] - dots[0]));
    fill.style.transform = `scaleY(${f.toFixed(4)})`;
    head.style.transform = `translateY(${(f * (dots[N] - dots[0])).toFixed(1)}px)`;
    head.style.opacity = P > -0.2 && P < N + 0.2 ? "1" : "0";
    rows.forEach((r, k) => {
      if (P >= k - 0.04) r.classList.add("in");
      else if (P < k - 0.3) r.classList.remove("in");
    });
  }
  /** Active step with hysteresis (moves forward eagerly, back only after a quarter step). */
  const actAt = (P: number) => {
    const raw = P < -0.04 ? -1 : Math.min(N, Math.floor(P + 0.04));
    if (act < 0 || raw > act) return raw;
    if (P < act - 0.25) return P < -0.29 ? -1 : Math.min(N, Math.floor(P + 0.25));
    return act;
  };
  function setAct(a: number) {
    if (a === act) return;
    const prev = act;
    act = a;
    rows.forEach((el, k) => {
      el.classList.toggle("on", k === a);
      el.classList.toggle("pa", k < a);
      el.classList.remove("deep");
    });
    clearTimeout(deepT);
    if (a >= 0) {
      const el = rows[a];
      deepT = setTimeout(
        () => {
          if (act === a) el.classList.add("deep");
        },
        RM ? 0 : 260,
      );
    }
    if (prev >= 0) opts.onStep();
  }

  let apT: number | null = null;
  let apH = 0;
  let tlT = 0;
  const apM = () => {
    const a = section.getBoundingClientRect();
    apT = a.top + scrollY;
    apH = a.height;
    tlT = tl.getBoundingClientRect().top + scrollY;
  };
  function frame() {
    running = false;
    if (apT === null) apM();
    const top = apT! - scrollY;
    const vh = innerHeight;
    if (top + apH < -vh * 0.5 || top > vh * 1.5) return;
    const Pt = prog(vh);
    if (Ps === null || RM || Math.abs(Pt - Ps) > 2) Ps = Pt;
    else Ps += (Pt - Ps) * 0.14;
    draw(Ps);
    setAct(actAt(Ps));
    if (Math.abs(Pt - Ps) > 0.0008) kick();
  }
  function kick() {
    if (!running && !disposed) {
      running = true;
      raf = requestAnimationFrame(frame);
    }
  }
  const reset = () => {
    if (disposed) return;
    measure();
    Ps = null;
    kick();
  };

  const ro = new ResizeObserver(() => {
    apT = null;
    kick();
  });
  ro.observe(rootEl);
  const offScroll = opts.onScroll(kick);
  const onResize = () => {
    apT = null;
    reset();
  };
  addEventListener("resize", onResize);
  addEventListener("load", reset);
  measure();
  kick();
  document.fonts?.ready.then(reset);

  return {
    reset,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(deepT);
      ro.disconnect();
      offScroll();
      removeEventListener("resize", onResize);
      removeEventListener("load", reset);
    },
  };
}
