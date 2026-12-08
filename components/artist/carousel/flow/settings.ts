"use client";
/* Tunable look of the home carousel (double flow + background). Visitors always get DEFAULTS; opening
   the site once with ?tune shows a small panel (./FlowTuner) whose values are kept in localStorage
   on this browser until "reset" / closing the panel. */
import { useCallback, useEffect, useState } from "react";

export type FlowSettings = {
  /** Where a leaving card has faded out on its way off screen: 0 = right after the centre, 1 = off screen. */
  fadeAt: number;
  /** Card height as a share of the viewport height (desktop). */
  cardSize: number;
  /** Curvature of the two lanes (0.1 ≈ straight diagonals, 0.9 = round almond). */
  bend: number;
  /** Share of each card step, on either side of a card, where the moving stack holds it in focus (0 = off). */
  dwell: number;
  glow: boolean;
  lines: boolean;
  grain: boolean;
};

export const DEFAULTS: FlowSettings = { fadeAt: 0.55, cardSize: 0.65, bend: 0.35, dwell: 0.18, glow: true, lines: false, grain: true };

const KEY = "artist-flow-tune";
const EVENT = "artist-flow-tune";

function read(): { open: boolean; values: FlowSettings } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { open: true, values: { ...DEFAULTS, ...JSON.parse(raw) } };
  } catch {}
  return { open: false, values: DEFAULTS };
}

/** Current settings + whether the tuning panel is enabled on this browser. */
export function useFlowSettings() {
  const [state, setState] = useState<{ open: boolean; values: FlowSettings }>({ open: false, values: DEFAULTS });
  useEffect(() => {
    if (new URLSearchParams(location.search).has("tune") && !localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(DEFAULTS));
    const sync = () => setState(read());
    sync();
    addEventListener(EVENT, sync);
    addEventListener("storage", sync);
    return () => {
      removeEventListener(EVENT, sync);
      removeEventListener("storage", sync);
    };
  }, []);
  const set = useCallback((patch: Partial<FlowSettings>) => {
    localStorage.setItem(KEY, JSON.stringify({ ...read().values, ...patch }));
    dispatchEvent(new Event(EVENT));
  }, []);
  const reset = useCallback(() => {
    localStorage.setItem(KEY, JSON.stringify(DEFAULTS));
    dispatchEvent(new Event(EVENT));
  }, []);
  const close = useCallback(() => {
    localStorage.removeItem(KEY);
    dispatchEvent(new Event(EVENT));
  }, []);
  return { ...state, set, reset, close };
}
