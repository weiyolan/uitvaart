/* Quote builder settings (options, labels, prices). Owned by overlays/QuoteBuilder
   + sections/QuoteTeaser — the type and EN defaults are filled in from the
   design's constants (PRE, LIC, WAI, BUD, HF, …). Pricing logic: ../quote/pricing.ts. */
export type QuoteContent = Record<string, unknown>;
export const QUOTE_DEFAULTS: QuoteContent = {};
