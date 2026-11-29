/* Text effects (ported from the design's engine): scramble a label in place. */
import { prefersReducedMotion } from "./util";

const GL = "!<>-_\\/[]{}=+*^?#01";
const rnd = () => GL[Math.floor(Math.random() * GL.length)];

type Scrambled = HTMLElement & { _t?: ReturnType<typeof setInterval> };
type TextNode = Text & { _o?: string };
type Walked = HTMLElement & { _st?: ReturnType<typeof setInterval> | 0 };

/** Scrambles `el` towards its `data-o` text (work rows, menu items). */
export function scramble(el: HTMLElement | null) {
  if (!el) return;
  const s = el as Scrambled;
  const o = el.dataset.o ?? el.textContent ?? "";
  let f = 0;
  clearInterval(s._t);
  s._t = setInterval(() => {
    f++;
    el.textContent = o
      .split("")
      .map((c, k) => (k < f * 1.6 || c === " " ? c : rnd()))
      .join("");
    if (f * 1.6 >= o.length) {
      clearInterval(s._t);
      el.textContent = o;
    }
  }, 28);
}

/** Scrambles every text node inside `el` and restores it (buttons, labels). */
export function scrambleText(el: Element | null, speed = 1.5) {
  if (!el || prefersReducedMotion()) return;
  const host = el as Walked;
  const nodes: TextNode[] = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = w.nextNode())) if (n.nodeValue?.trim()) nodes.push(n as TextNode);
  if (!nodes.length) return;
  nodes.forEach((t) => {
    if (t._o == null || (!host._st && t.nodeValue !== t._o)) t._o = t.nodeValue ?? "";
  });
  clearInterval(host._st || undefined);
  let f = 0;
  const tot = Math.max(...nodes.map((t) => t._o!.length));
  host._st = setInterval(() => {
    f++;
    nodes.forEach((t) => {
      t.nodeValue = t
        ._o!.split("")
        .map((c, k) => (k < f * speed || c === " " || c === " " ? c : rnd()))
        .join("");
    });
    if (f * speed >= tot) {
      clearInterval(host._st || undefined);
      host._st = 0;
      nodes.forEach((t) => (t.nodeValue = t._o!));
    }
  }, 30);
}
