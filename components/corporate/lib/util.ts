/* Small shared helpers (ported from the design's engine). */
export const pad = (n: number) => String(n).padStart(2, "0");
export const p4 = (n: number) => String(n).padStart(4, "0");
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** easeInOutCubic */
export const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** localStorage that never throws (private mode, blocked storage). */
export const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

/** Brussels clock, "14:05". */
export const clockFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit" });

export const MOB_MAX = 900;
export const isMob = () => typeof window !== "undefined" && window.innerWidth <= MOB_MAX;
export const prefersReducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () => typeof window !== "undefined" && matchMedia("(hover:hover) and (pointer:fine)").matches;
