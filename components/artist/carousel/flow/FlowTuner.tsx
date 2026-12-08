"use client";
/* Tuning panel for the home carousel — only on a browser that opened the site with ?tune
   (see ./settings). Values apply live and stay on this browser; "copy" puts them on the clipboard. */
import { DEFAULTS, useFlowSettings, type FlowSettings } from "./settings";

type Slider = { key: "fadeAt" | "cardSize" | "bend" | "dwell"; label: string; min: number; max: number; lo?: string; hi?: string };
const SLIDERS: Slider[] = [
  { key: "fadeAt", label: "fade out", min: 0, max: 1, lo: "mid", hi: "off-screen" },
  { key: "cardSize", label: "card size", min: 0.5, max: 0.82 },
  { key: "bend", label: "bend", min: 0.1, max: 0.9 },
  { key: "dwell", label: "linger in focus", min: 0, max: 0.9, lo: "off", hi: "strong" },
];
const TOGGLES: { key: "glow" | "lines" | "grain"; label: string }[] = [
  { key: "glow", label: "photo glow" },
  { key: "lines", label: "flow lines" },
  { key: "grain", label: "grain + vignette" },
];

export default function FlowTuner() {
  const { open, values, set, reset, close } = useFlowSettings();
  if (!open) return null;
  const copy = () => navigator.clipboard?.writeText(JSON.stringify(values));
  const changed = (Object.keys(DEFAULTS) as (keyof FlowSettings)[]).some((k) => values[k] !== DEFAULTS[k]);
  return (
    <div
      data-flow-tuner=""
      className="fixed right-4 bottom-16 z-[60] w-[280px] rounded-md border border-white/15 bg-black/75 backdrop-blur-md p-3 font-mono text-[11px] text-white/85 shadow-xl"
      onWheel={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between uppercase tracking-[0.14em] text-white/55">
        <span>carousel</span>
        <span className="flex gap-2">
          <button type="button" className="hover:text-white" onClick={copy}>copy</button>
          {changed ? <button type="button" className="hover:text-white" onClick={reset}>reset</button> : null}
          <button type="button" className="hover:text-white" aria-label="close" onClick={close}>×</button>
        </span>
      </div>
      {SLIDERS.map((s) => (
        <label key={s.key} className="mb-1.5 block">
          <span className="flex justify-between">
            <span>{s.label}</span>
            <span className="text-[#d9b36c]">{values[s.key].toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={s.min}
            max={s.max}
            step={0.01}
            value={values[s.key]}
            onChange={(e) => set({ [s.key]: +e.target.value })}
            className="w-full accent-[#d9b36c]"
          />
          {s.lo ? (
            <span className="flex justify-between text-white/40">
              <span>{s.lo}</span>
              <span>{s.hi}</span>
            </span>
          ) : null}
        </label>
      ))}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {TOGGLES.map((t) => (
          <label key={t.key} className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={values[t.key]} onChange={(e) => set({ [t.key]: e.target.checked })} className="accent-[#d9b36c]" />
            {t.label}
          </label>
        ))}
      </div>
    </div>
  );
}
