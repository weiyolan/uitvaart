"use client";
/* A range slider bound to one of the quote store's shared ranges (guests / budget). */
import { useMemo } from "react";
import { RangeSlider } from "./RangeSlider";
import { rangePositions, rangeText, setRange, useQuoteState, type QuoteStore, type RangeId } from "../../quote/store";

export function QuoteRange({ st, id, range, mini }: { st: QuoteStore; id: string; range: RangeId; mini?: boolean }) {
  const c = st.content;
  const s = useQuoteState(st);
  const cfg = range === "gst" ? c.guests : c.budget;
  const pos = useMemo(() => rangePositions(c, range), [c, range]);
  const last = cfg.values.length - 1;
  return (
    <RangeSlider
      id={id}
      pos={pos}
      value={s.ranges[range]}
      aria={cfg.aria}
      ends={cfg.ends}
      note={cfg.note}
      offLabel={cfg.offLabel}
      mini={mini}
      tick={(k) => cfg.ticks[k] || (k === last ? cfg.ends[1] : "")}
      full={(a, b) => (range === "gst" ? rangeText.gstFull(c, a, b) : rangeText.budFull(c, a, b))}
      onChange={(p) => setRange(st, range, p)}
    />
  );
}
