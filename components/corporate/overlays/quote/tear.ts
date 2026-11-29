/* Torn paper edges: a random zig-zag clip-path along the top and bottom (the design's tear()). */
export function tear(el: HTMLElement | null) {
  if (!el) return;
  const h = el.offsetHeight;
  const w = el.offsetWidth;
  if (!h) return;
  const pts: string[] = [];
  const N = Math.round(w / 7);
  for (let k = 0; k <= N; k++) pts.push(`${((k / N) * 100).toFixed(2)}% ${(k % 2 ? 2 + Math.random() * 5 : Math.random() * 1.5).toFixed(1)}px`);
  for (let k = N; k >= 0; k--) pts.push(`${((k / N) * 100).toFixed(2)}% calc(100% - ${(k % 2 ? 2 + Math.random() * 5 : Math.random() * 1.5).toFixed(1)}px)`);
  el.style.clipPath = `polygon(${pts.join(",")})`;
}
