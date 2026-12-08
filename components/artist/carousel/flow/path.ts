/* The double flow: two lanes that come in from 7 and 8 o'clock, meet (tangentially) at the centre and
   bend back out to 2 and 1 o'clock. Each lane = two quadratic Béziers joined smoothly at the centre.
   Coordinates are px relative to the centre of the card box. Pure maths, no DOM. */
export type P = [number, number];
export type Lane = { T: P; inSeg: [P, P, P]; outSeg: [P, P, P] };

// [entry, exit] clock positions per lane: A = lower (7 → 2), B = upper (8 → 1).
const CLOCK: [number, number][] = [
  [7, 2],
  [8, 1],
];
// How far behind the waiting cards bunch up (larger = more spread along the lane).
const SPREAD = 2.2;
// The card is off screen at about this exit-path progress (the exit runs far out for a straight-ish motion).
const OFF_SCREEN_U = 0.65;
const MAX_ROT = 0.157; // rad ≈ 9°

const clockDir = (h: number, xs: number, ys: number): P => {
  const a = (h / 12) * Math.PI * 2;
  return [Math.sin(a) * xs, -Math.cos(a) * ys];
};
const norm = ([x, y]: P): P => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const scaleP = ([x, y]: P, k: number): P => [x * k, y * k];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Lanes for a viewport. `narrow` (phones, portrait): the almond is squeezed horizontally and mirrored
    vertically — the waiting cards sit in the free space above the card (10–11 o'clock) instead of
    behind the project strip + description below it; passed cards leave downwards (4–5 o'clock). */
export function buildLanes(width: number, height: number, bend: number, narrow = false): Lane[] {
  const half = Math.hypot(width, height) / 2;
  const rin = half * (narrow ? 0.5 : 0.7);
  const rout = half * 1.9;
  const xs = narrow ? 0.45 : 1;
  const ys = narrow ? -1 : 1;
  return CLOCK.map(([inH, outH]) => {
    const din = clockDir(inH, xs, ys);
    const dout = clockDir(outH, xs, ys);
    const T = norm([dout[0] - din[0], dout[1] - din[1]]);
    return {
      T,
      inSeg: [[0, 0], scaleP(T, -bend * rin), scaleP(norm(din), rin)],
      outSeg: [[0, 0], scaleP(T, bend * rout * 0.6), scaleP(norm(dout), rout)],
    };
  });
}

export function quad([p0, p1, p2]: [P, P, P], t: number): P {
  const m = 1 - t;
  return [m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0], m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1]];
}
function quadD([p0, p1, p2]: [P, P, P], t: number): P {
  return [2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])];
}
/** Signed angle between v and the lane's direction through the centre (rad). */
function turn(v: P, T: P) {
  const d = Math.atan2(v[1], v[0]) - Math.atan2(T[1], T[0]);
  return Math.atan2(Math.sin(d), Math.cos(d));
}

/** Progress along the incoming curve for a card `d` cards behind the focus. */
export const waitU = (d: number) => 1 - Math.exp(-d / SPREAD);

/** Opacity of a leaving card at exit progress u. fadeAt 0 → gone just after the centre, 1 → off screen first. */
export function exitOpacity(u: number, fadeAt: number) {
  const end = 0.08 + (OFF_SCREEN_U - 0.05) * fadeAt;
  const start = Math.max(0, end - (0.1 + 0.25 * (1 - fadeAt)));
  const k = clamp((u - start) / (end - start), 0, 1);
  return 1 - k * k * (3 - 2 * k);
}

/** Position of a card on its lane. s = cards past the focus (s > 0: leaving, s < 0: waiting). */
export function place(s: number, lane: Lane) {
  if (s <= 0) {
    const d = -s;
    const u = waitU(d);
    const [x, y] = quad(lane.inSeg, u);
    const tg = quadD(lane.inSeg, u); // points away from the centre
    const rot = clamp(turn([-tg[0], -tg[1]], lane.T) * 0.35, -MAX_ROT, MAX_ROT) * Math.min(d, 1);
    return { x, y, scale: 1 / (1 + 0.2 * d), rot, u: 0 };
  }
  const t = Math.min(s, 1.2);
  const u = Math.min(1, 0.4 * t + 0.6 * t * t);
  const [x, y] = quad(lane.outSeg, u);
  const rot = clamp(turn(quadD(lane.outSeg, u), lane.T) * 0.35, -MAX_ROT, MAX_ROT) * Math.min(t * 3, 1);
  return { x, y, scale: 1 + 0.5 * u, rot, u };
}

/** SVG path of a whole lane (entry → centre → exit), scaled about the centre by k, offset by (cx, cy). */
export function lanePath(lane: Lane, cx: number, cy: number, k = 1) {
  const p = ([x, y]: P) => `${(cx + x * k).toFixed(1)} ${(cy + y * k).toFixed(1)}`;
  const [, a1, a2] = lane.inSeg;
  const [, b1, b2] = lane.outSeg;
  return `M${p(a2)} Q${p(a1)} ${p([0, 0])} Q${p(b1)} ${p(b2)}`;
}
