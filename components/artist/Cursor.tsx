"use client";
/* Port of the old src/components/Cursor.jsx.
   Circle-and-dot cursor: fine pointers only, respects reduced motion. The dot follows the pointer; the ring
   trails behind and settles around it when the pointer rests. Ring and dot both invert what's under them
   (difference blend). Hidden until the first move, when the pointer leaves the window, over text fields and
   over [data-native-cursor]. Large clickables opt in with [data-cursor-label] (ring grows and shows the label).
   Ring + dot live in a manual popover (top layer), re-raised whenever a <dialog> opens, so the cursor is
   drawn above modal dialogs (the contact card) too — z-index cannot reach above the top layer. */
import { useEffect } from "react";

const BIG = "a, button, [role=button], label, .cursor-pointer, .picture-thumb";
const TEXT = "input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable]";
const NATIVE = "[data-native-cursor]";
const LABEL = "[data-cursor-label]";
const EASE = 0.16; // share of the remaining distance the ring covers per frame
const BIG_MAX = 320; // px: clickables wider or taller than this keep the small ring

// Localised label for [data-cursor-label] on cards that open a page.
export const cursorViewLabel = (locale: string) => (locale === "fr" ? "Voir" : locale === "nl" ? "Bekijk" : "View");

export default function Cursor() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ring = document.createElement("div");
    const dot = document.createElement("div");
    ring.className = "cursor";
    dot.className = "cursor-dot";
    const layer = document.createElement("div");
    layer.className = "cursor-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.append(ring, dot);
    document.body.append(layer);
    document.body.classList.add("has-cursor");
    const popover = typeof layer.showPopover === "function";
    // Topmost = the last element shown in the top layer: show again after every dialog that opens.
    const raise = () => {
      if (!popover) return;
      try {
        if (layer.matches(":popover-open")) layer.hidePopover();
        layer.showPopover();
      } catch {
        /* not connected yet / unsupported: the plain fixed layer still works */
      }
    };
    if (popover) layer.popover = "manual";
    raise();
    const dialogs = new MutationObserver((list) => {
      if (list.some((m) => m.target instanceof HTMLDialogElement && m.target.open)) raise();
    });
    dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });

    let x = 0, y = 0, rx = 0, ry = 0, frame = 0, seen = false;

    const tick = () => {
      rx += (x - rx) * EASE;
      ry += (y - ry) * EASE;
      if (Math.abs(x - rx) < 0.1 && Math.abs(y - ry) < 0.1) {
        rx = x;
        ry = y;
        frame = 0;
      } else frame = requestAnimationFrame(tick);
      // `translate`, not `transform`: it applies after `scale`, so the click scale stays centred on the ring
      ring.style.translate = `${rx}px ${ry}px`;
    };

    const show = (on: boolean) => {
      ring.classList.toggle("on", on);
      dot.classList.toggle("on", on);
    };
    const move = (e: MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
      // First move (or back from outside the window): start the ring on the pointer, not at 0,0.
      if (!seen) {
        rx = x;
        ry = y;
        seen = true;
      }
      dot.style.translate = `${x}px ${y}px`;
      if (!frame) frame = requestAnimationFrame(tick);
      const el = e.target as Element;
      const labelled = el.closest?.(LABEL) as HTMLElement | null;
      const label = labelled?.dataset.cursorLabel || "";
      if (ring.dataset.label !== label) ring.dataset.label = label;
      ring.classList.toggle("label", !!label);
      const hit = label ? null : el.closest?.(BIG);
      const r = hit?.getBoundingClientRect();
      ring.classList.toggle("big", !!r && r.width <= BIG_MAX && r.height <= BIG_MAX);
      const native = !!el.closest?.(NATIVE);
      document.body.classList.toggle("native-cursor", native);
      show(!native && !el.closest?.(TEXT));
    };
    const out = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      show(false);
      seen = false;
    };
    const hide = () => show(false);
    const press = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      ring.classList.remove("bounce");
      ring.classList.add("press");
    };
    const release = () => {
      if (!ring.classList.contains("press")) return;
      ring.classList.remove("press");
      void ring.offsetWidth; // restart the animation on quick double clicks
      ring.classList.add("bounce");
    };
    const settled = () => ring.classList.remove("bounce");

    addEventListener("mousemove", move, { passive: true });
    document.addEventListener("mouseout", out);
    addEventListener("blur", hide);
    addEventListener("pointerdown", press, { passive: true });
    addEventListener("pointerup", release, { passive: true });
    ring.addEventListener("animationend", settled);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("mousemove", move);
      document.removeEventListener("mouseout", out);
      removeEventListener("blur", hide);
      removeEventListener("pointerdown", press);
      removeEventListener("pointerup", release);
      document.body.classList.remove("has-cursor", "native-cursor");
      dialogs.disconnect();
      layer.remove();
    };
  }, []);
  return null;
}
