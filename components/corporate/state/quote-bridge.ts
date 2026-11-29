"use client";
/* What the quote builder shares with the rest of the page (contact cells,
   live contact ticket, mobile bar). The builder writes, others read. */
import { useSyncExternalStore } from "react";

export type QuoteRows = [section: string, rows: [label: string, value: string][]][];

export type QuoteSnapshot = {
  /** Everything filled in so far, per section (the live contact ticket). */
  rows: QuoteRows;
  /** Pre-filled message for WhatsApp / e-mail ("Hi Milo, I'd like to plan a short call…"). */
  callMessage: string;
  /** Number of quote-teaser options saved on this device. */
  saved: number;
  /** The quote teaser's "saved options" tray is showing (mobile bar hides). */
  trayOn: boolean;
};

export const EMPTY_QUOTE: QuoteSnapshot = {
  rows: [],
  callMessage: "Hi Milo, I'd like to plan a short call about an event.",
  saved: 0,
  trayOn: false,
};

export type QuoteBridge = {
  get: () => QuoteSnapshot;
  set: (patch: Partial<QuoteSnapshot>) => void;
  subscribe: (fn: () => void) => () => void;
};

export function createQuoteBridge(): QuoteBridge {
  let snap = EMPTY_QUOTE;
  const subs = new Set<() => void>();
  return {
    get: () => snap,
    set: (patch) => {
      snap = { ...snap, ...patch };
      subs.forEach((f) => f());
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
  };
}

export function useQuoteSnapshot(b: QuoteBridge): QuoteSnapshot {
  return useSyncExternalStore(b.subscribe, b.get, () => EMPTY_QUOTE);
}
