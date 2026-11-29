/* SVG path geometry for the "goo" shapes (contact cells, approach rows). */
export type Box = { x: number; y: number; w: number; h: number; r: number };

const f = (v: number) => v.toFixed(1);

/** Rounded rectangle path. */
export function gooRR(x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`;
}

/** How far a rounded box's edge is inset at vertical offset dy from its centre. */
export function gooIn(R: Box, dy: number) {
  const s = R.h / 2 - R.r;
  if (Math.abs(dy) <= s) return 0;
  const e = Math.min(R.r, Math.abs(dy) - s);
  return R.r - Math.sqrt(Math.max(0, R.r * R.r - e * e));
}

/** Small droplet tip. */
export function gooTip(x: number, cy: number, L: number, h: number, dir: number) {
  if (L < 0.5 || h < 0.5) return "";
  if (dir < 0) h = -h;
  return `M${f(x - dir * 2)} ${f(cy - h)}Q${f(x + dir * L * 0.9)} ${f(cy - h * 0.55)} ${f(x + dir * L)} ${f(cy)}Q${f(x + dir * L * 0.9)} ${f(cy + h * 0.55)} ${f(x - dir * 2)} ${f(cy + h)}Z`;
}

/** Neck joining box A (left) and box B (right). */
export function gooNeckS(A: Box, B: Box, ca: number, cb: number, hE: number, hM: number) {
  const xa = A.x + A.w - gooIn(A, hE + (ca - (A.y + A.h / 2))) - 1.5;
  const xb = B.x + gooIn(B, hE + (cb - (B.y + B.h / 2))) + 1.5;
  const mx = (A.x + A.w + B.x) / 2;
  const my = (ca + cb) / 2;
  const dh = (hE - hM) * 0.58;
  return (
    `M${f(xa)} ${f(ca - hE)}C${f(xa)} ${f(ca - hE + dh)} ${f(xa + (mx - xa) * 0.5)} ${f(my - hM)} ${f(mx)} ${f(my - hM)}C${f(mx + (xb - mx) * 0.5)} ${f(my - hM)} ${f(xb)} ${f(cb - hE + dh)} ${f(xb)} ${f(cb - hE)}` +
    `L${f(xb)} ${f(cb + hE)}C${f(xb)} ${f(cb + hE - dh)} ${f(mx + (xb - mx) * 0.5)} ${f(my + hM)} ${f(mx)} ${f(my + hM)}C${f(xa + (mx - xa) * 0.5)} ${f(my + hM)} ${f(xa)} ${f(ca + hE - dh)} ${f(xa)} ${f(ca + hE)}Z`
  );
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Rect = Omit<Box, "r"> & { r?: number };
export function gooMix(R0: Rect, R1: Rect, t: number): Box {
  return { x: lerp(R0.x, R1.x, t), y: lerp(R0.y, R1.y, t), w: lerp(R0.w, R1.w, t), h: lerp(R0.h, R1.h, t), r: lerp(R0.r ?? 0, R1.r ?? 0, t) };
}
