"use client";
/* Bottom bar of the artist home (was a row of ASCII "*" markers): a fixed "03 / 21" counter and a scale of
   thin ticks, one per project. The active tick stands tall and bright, its neighbours a step down, so the
   position reads at a glance while the stack moves. Every tick is a button (jumps to that project); on
   hover it grows and the project's title floats above it. */
import { useState } from "react";

const pad2 = (n: number) => String(n).padStart(2, "0");

export default function ProjectScale({ activeIndex, labels, onSelect }: { activeIndex: number; labels: string[]; onSelect?: (i: number) => void }) {
  const total = labels.length;
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="flex items-center gap-4 md:gap-6 min-w-0 flex-1">
      <span className="font-mono text-xs md:text-sm tabular-nums text-foreground/70 whitespace-nowrap shrink-0">
        <span className="text-foreground">{pad2(activeIndex + 1)}</span> / {pad2(total)}
      </span>
      <div className="relative flex items-end justify-between flex-1 min-w-0 max-w-[min(56vw,520px)] h-6 pointer-events-auto" onMouseLeave={() => setHover(null)}>
        {labels.map((label, i) => {
          // Wrapped distance to the active project (the stack loops).
          const raw = Math.abs(i - activeIndex);
          const d = Math.min(raw, total - raw);
          const h = i === hover ? 18 : d === 0 ? 16 : d === 1 ? 10 : 7;
          const o = d === 0 ? 1 : i === hover ? 0.9 : d === 1 ? 0.55 : 0.32;
          return (
            <button
              key={i}
              type="button"
              aria-label={label}
              aria-current={d === 0 ? "true" : undefined}
              onClick={() => onSelect?.(i)}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className={`relative flex items-end justify-center h-full w-2 -mx-[3px] cursor-pointer focus:outline-hidden ${total > 30 ? "max-[400px]:w-1" : ""}`}
            >
              <span
                aria-hidden
                className="block w-px md:w-[2px] bg-foreground rounded-full"
                style={{ height: h, opacity: o, transition: "height .45s cubic-bezier(.22,1,.36,1), opacity .45s ease" }}
              />
            </button>
          );
        })}
        {hover !== null ? (
          <span
            aria-hidden
            className="absolute bottom-full mb-2 font-mono text-[11px] md:text-xs text-foreground whitespace-nowrap pointer-events-none [text-shadow:0_1px_10px_rgb(0_0_0/0.9)]"
            style={{
              left: `${total > 1 ? (hover / (total - 1)) * 100 : 0}%`,
              transform: `translateX(${hover === 0 ? "-4px" : hover === total - 1 ? "calc(-100% + 4px)" : "-50%"})`,
            }}
          >
            {`${pad2(hover + 1)}  ${labels[hover]}`}
          </span>
        ) : null}
      </div>
    </div>
  );
}
