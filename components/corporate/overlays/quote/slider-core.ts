/* Shared bits of the canvas sliders (the design's mkSl / mkRg): theme colours,
   HiDPI sizing and the spring that moves a thumb towards its target. */
import { prefersReducedMotion } from "../../lib/util";

export type SlColors = { fg: string; ac: string; bg: string; fm: string };

/** Theme colours from the root's CSS variables (re-read after a light/dark switch). */
export function readColors(root: Element | null): SlColors {
  const cs = root ? getComputedStyle(root) : null;
  const v = (k: string) => cs?.getPropertyValue(k).trim() || "";
  return { fg: v("--fg") || "#111", ac: v("--ac") || "#e5533d", bg: v("--bg") || "#fff", fm: v("--fm") || "monospace" };
}

/** Sizes the canvas to its box (device pixels, max 2×). Returns the CSS width (0 = hidden). */
export function sizeCanvas(cv: HTMLCanvasElement, c: CanvasRenderingContext2D, box: HTMLElement, H: number) {
  const w = box.clientWidth;
  if (!w) return 0;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.width = w + "px";
  cv.style.height = H + "px";
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return w;
}

/** A thumb: p = position (spring), bx = lagging bump centre, hold = grab amount. */
export type Thumb = { p: number; tgt: number; v: number; bx: number; hold: number };

/** One spring step; returns true while the thumb is still moving. */
export function stepThumb(t: Thumb, held: boolean, rm = prefersReducedMotion()) {
  if (rm) {
    t.p = t.bx = t.tgt;
    t.v = 0;
    t.hold = held ? 1 : 0;
    return false;
  }
  const k = held ? 0.3 : 0.13;
  const d = held ? 0.6 : 0.74;
  t.v = (t.v + (t.tgt - t.p) * k) * d;
  t.p += t.v;
  t.bx += (t.p - t.bx) * (held ? 0.14 : 0.2);
  t.hold += ((held ? 1 : 0) - t.hold) * (held ? 0.22 : 0.1);
  return Math.abs(t.tgt - t.p) > 0.0003 || Math.abs(t.v) > 0.0003 || t.hold > 0.003 || Math.abs(t.p - t.bx) > 0.0004;
}

/** Height of the line's bump under a thumb at x. */
export function bump(t: Thumb, x: number, X: (q: number) => number, span: number) {
  const s = 22 + Math.min(80, Math.abs(t.p - t.bx) * span * 0.9) + t.hold * 8;
  return t.hold * 17 * Math.exp(-((x - X(t.bx)) ** 2) / (2 * s * s));
}

/** Draws the rounded thumb with its grip line. */
export function drawKnob(c: CanvasRenderingContext2D, x: number, top: number, fill: string, grip: string, alpha = 1) {
  c.globalAlpha = alpha;
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x - 7, top, 14, 22, 7);
  c.fill();
  c.fillStyle = grip;
  c.globalAlpha = 0.9;
  c.beginPath();
  c.roundRect(x - 1, top + 6, 2, 10, 1);
  c.fill();
}

/** Restarts a CSS animation class. */
export function restartClass(el: Element, cls: string) {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}
