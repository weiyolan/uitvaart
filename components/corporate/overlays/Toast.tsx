"use client";
import { useCorp } from "../state/CorpProvider";

/** Short status message at the bottom (corp.toast(msg)). */
export function Toast() {
  const { toastState } = useCorp();
  return (
    <div id="toast" className={toastState.on ? "on" : undefined} role="status" aria-live="polite">
      {toastState.msg}
    </div>
  );
}
