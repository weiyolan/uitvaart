/* Helpers for the corporate site's small texts. The labels themselves are fixed
   in code: lib/ui-strings (CORPORATE_UI / CORPORATE_QUOTE_UI, EN). `textsFrom`
   still overlays Studio values for the quote option texts (corporate-texts.ts). */
import { CORPORATE_QUOTE_UI, CORPORATE_UI } from "../../../lib/ui-strings/corporate.en";

export const UI_DEFAULTS = CORPORATE_UI;
export const QUOTE_UI_DEFAULTS = CORPORATE_QUOTE_UI;

/** Same shape as the defaults, every leaf a string. */
type Texts<T> = T extends string ? string : T extends readonly unknown[] ? { [K in keyof T]: Texts<T[K]> } : { [K in keyof T]: Texts<T[K]> };
export type UiTexts = Texts<typeof UI_DEFAULTS>;
export type QuoteUiTexts = Texts<typeof QUOTE_UI_DEFAULTS>;

/** "{n} frames" + { n: 3 } → "3 frames". */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** A text that can be edited: it has at least one letter. */
export const editable = (s: string) => /\p{L}/u.test(s);

/** Studio field name of array element i ("p1", "p2" …): field names may not start with a digit. */
export const itemField = (i: number) => `p${i + 1}`;

type Intl = { language?: string | null; _key?: string; value?: string | null }[];

function locOf(f: unknown, lang: string): string {
  if (!Array.isArray(f)) return "";
  const a = f as Intl;
  const of = (l: string) => a.find((e) => (e.language ?? e._key) === l)?.value?.trim() || "";
  return of(lang) || of("en");
}

/** Defaults overlaid with the Studio values (in `lang`, else EN, else the default). */
export function textsFrom<T>(defaults: T, raw: unknown, lang: string): Texts<T> {
  const walk = (d: unknown, r: unknown): unknown => {
    if (typeof d === "string") {
      const v = editable(d) ? locOf(r, lang) : "";
      // Keep the default's outer spaces: the layout leans on them ("Plan a call " + arrow).
      return v ? d.match(/^\s*/)![0] + v + d.match(/\s*$/)![0] : d;
    }
    const src = (r && typeof r === "object" && !Array.isArray(r) ? r : {}) as Record<string, unknown>;
    if (Array.isArray(d)) return d.map((v, i) => walk(v, src[itemField(i)]));
    if (d && typeof d === "object") return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, walk(v, src[k])]));
    return d;
  };
  return walk(defaults, raw) as Texts<T>;
}
