/* Offerte-instellingen (Sanity "corporateQuote") → QuoteContent. Options keep
   their keys (pricing uses them); prices, percentages and wording are
   overridden where filled in. Amounts shown in labels ("+€300", "+40%") follow
   the prices. */
import type { CORPORATE_QUERY_RESULT } from "@/sanity/types";
import type { Locale } from "@/lib/i18n";
import { QUOTE_DEFAULTS, budgetField, type QuoteContent } from "./quote";
import { textsFrom } from "./ui";

type Raw = NonNullable<CORPORATE_QUERY_RESULT["quote"]>;
type Intl = { language?: string | null; _key?: string; value?: string | null }[] | null | undefined;

/** Value of an internationalized field in `lang`, else English, else "". */
export function loc(f: unknown, lang: Locale): string {
  if (!Array.isArray(f)) return "";
  const a = f as Intl & object[];
  const of = (l: string) => a.find((e) => (e.language ?? e._key) === l)?.value?.trim() || "";
  return of(lang) || of("en");
}

const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const swap = (s: string, from: string, to: string) => (from === to ? s : s.split(from).join(to));

/* The texts of every option (Studio: Offerte-instellingen → per step), keyed
   by option key. Only these properties are editable; keys, prices and the
   pricing stay in code. */
const OPTION_PROPS = {
  medium: ["label", "name"],
  extras: ["label", "small", "value", "receipt", "infoAria"],
  rush: ["label", "small", "value", "receipt"],
  speed: ["label", "small", "value", "receipt"],
  lic: ["title", "ds", "ft", "value", "receipt", "receiptSub", "tick", "tickShort", "slider", "sliderNote", "waiverName"],
  credit: ["title", "value", "ft", "pt"],
} as const;
type OptionList = keyof typeof OPTION_PROPS;

/** Studio titles of the option properties. */
export const OPTION_LABELS: Record<string, string> = {
  label: "Knop",
  small: "Kleine tekst",
  value: "In ticket & mail",
  receipt: "Bonnetje",
  receiptSub: "Bonnetje, 2e regel",
  infoAria: "Knop ⓘ (schermlezer)",
  name: "Naam",
  title: "Titel",
  ds: "Uitleg",
  ft: "Kleine regel",
  pt: "Prijsregel",
  tick: "Schuifregelaar",
  tickShort: "Schuifregelaar (gsm)",
  slider: "Schuifregelaar, gekozen",
  sliderNote: "Schuifregelaar, prijs",
  waiverName: "Naam in “zonder naamsvermelding”",
  t: "Titel",
  d: "Tekst",
  n: "Kleine regel",
};

/** Default texts of the options in the shape the Studio stores them. */
export function optionTextDefaults(D: QuoteContent = QUOTE_DEFAULTS) {
  const list = <L extends OptionList>(l: L) =>
    Object.fromEntries(
      (D[l] as unknown as Record<string, string | undefined>[]).map((o) => [
        o.key,
        Object.fromEntries(OPTION_PROPS[l].filter((k) => typeof o[k] === "string").map((k) => [k, o[k] as string])),
      ]),
    );
  return {
    medium: list("medium"),
    extras: list("extras"),
    info: Object.fromEntries(Object.entries(D.info).map(([k, i]) => [k, { t: i.t, d: i.d }])),
    rush: list("rush"),
    speed: list("speed"),
    lic: list("lic"),
    licInfo: Object.fromEntries(D.lic.map((l) => [l.key, { t: l.info.t, d: l.info.d, n: l.info.n }])),
    credit: list("credit"),
    creditInfo: { t: D.creditInfo.t, d: D.creditInfo.d, n: D.creditInfo.n },
    waiverInfo: { ...D.waiverInfo },
    doneSteps: [...D.doneSteps],
  };
}

/** QUOTE_DEFAULTS with the Studio's option texts and info-card photos. */
function withOptionTexts(D: QuoteContent, raw: unknown, photos: Record<string, { _ref?: string } | undefined>, lang: Locale): QuoteContent {
  const T = textsFrom(optionTextDefaults(D), raw, lang) as unknown as ReturnType<typeof optionTextDefaults>;
  const merge = <O extends { key: string }>(l: O[], t: Record<string, Record<string, string>>) => l.map((o) => ({ ...o, ...t[o.key] }));
  return {
    ...D,
    medium: merge(D.medium, T.medium),
    extras: merge(D.extras, T.extras),
    info: Object.fromEntries(Object.entries(D.info).map(([k, i]) => [k, { ...i, ...T.info[k], img: photos[k]?._ref || i.img }])),
    rush: merge(D.rush, T.rush),
    speed: merge(D.speed, T.speed),
    lic: merge(D.lic, T.lic).map((l) => ({ ...l, info: { ...l.info, ...T.licInfo[l.key] } })),
    credit: merge(D.credit, T.credit),
    creditInfo: { ...D.creditInfo, ...T.creditInfo },
    waiverInfo: { ...D.waiverInfo, ...T.waiverInfo },
    doneSteps: T.doneSteps,
  };
}

export function quoteFromSanity(raw: Raw | null | undefined, lang: Locale): QuoteContent {
  if (!raw) return QUOTE_DEFAULTS;
  const r = raw as Record<string, Record<string, unknown> | unknown[] | undefined>;
  const D = withOptionTexts(QUOTE_DEFAULTS, r.options, (r.infoPhotos ?? {}) as Record<string, { _ref?: string }>, lang);
  const prices = (r.prices ?? {}) as Record<string, unknown>;
  const licences = (r.licences ?? {}) as Record<string, unknown>;
  const budgets = (r.budgets ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const events = (r.events ?? {}) as Record<string, unknown>;
  const teaser = (r.teaser ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const pick = (f: unknown, d: string) => loc(f, lang) || d;

  const pricing = {
    ...D.pricing,
    dayRate: num(prices.dayRate, D.pricing.dayRate),
    material: num(prices.material, D.pricing.material),
    rushPerDay: num(prices.rushPerDay, D.pricing.rushPerDay),
    maxDays: num(prices.maxDays, D.pricing.maxDays),
  };

  // Label rewrites that follow the numbers.
  const presets = structuredClone(D.presets);
  const rushFrom = `+€${D.pricing.rushPerDay}/day`;
  const rushTo = `+€${pricing.rushPerDay}/day`;
  for (const p of Object.values(presets)) if (p.field === "rush") p.tag = swap(p.tag, rushFrom, rushTo);

  const speed = D.speed.map((s) => {
    const price = s.price > 0 ? num(prices[`speed_${s.key}`], s.price) : s.price;
    const from = `+€${s.price}`;
    const to = `+€${price}`;
    for (const p of Object.values(presets)) if (p.field === "speed" && p.option === s.key) p.tag = swap(p.tag, from, to);
    return { ...s, price, tag: swap(s.tag, from, to) };
  });

  const lic = D.lic.map((l) => {
    const pf = Math.round(l.factor * 100);
    const pw = Math.round(l.waiver * 100);
    const nf = num(licences[`${l.key}_factor`], pf);
    const nw = num(licences[`${l.key}_waiver`], pw);
    const from = `+${pf}%`;
    const to = `+${nf}%`;
    for (const p of Object.values(presets)) if (p.field === "lic" && p.option === l.key) p.tag = swap(p.tag, from, to);
    return {
      ...l,
      factor: nf / 100,
      waiver: nw / 100,
      pt: l.pt === undefined ? undefined : swap(l.pt, from, to),
      sliderNote: swap(l.sliderNote, from, to),
      info: { ...l.info, p: l.info.p ? nf : l.info.p },
    };
  });
  // "+20–60%" on the waiver preset follows the lowest / highest waiver.
  {
    const w = lic.map((l) => Math.round(l.waiver * 100));
    const dw = D.lic.map((l) => Math.round(l.waiver * 100));
    presets.waiver.tag = swap(presets.waiver.tag, `+${Math.min(...dw)}–${Math.max(...dw)}%`, `+${Math.min(...w)}–${Math.max(...w)}%`);
  }

  const budgetBrackets = D.budgetBrackets.map((b) => {
    const e = budgets[budgetField(b.key)];
    return { ...b, value: pick(e?.label, b.value), max: num(e?.max, b.max) };
  });

  const groups = D.teaser.groups.map((g) => {
    const e = teaser[g.key];
    if (!e) return g;
    const t = loc(e.title, lang);
    const m = t.match(/^([\s\S]*?)\*([\s\S]+?)\*\s*$/);
    return {
      ...g,
      tab: pick(e.tab, g.tab),
      title: (t ? (m ? [m[1], m[2]] : [t, ""]) : g.title) as [string, string],
      question: t ? t.replace(/\*/g, "") : g.question,
      included: { ...g.included, title: pick(e.includedTitle, g.included.title), text: pick(e.includedText, g.included.text) },
      cards: g.cards.map((c) => ({ ...c, title: pick(e[`${c.pre}_title`], c.title), text: pick(e[`${c.pre}_text`], c.text) })),
    };
  });

  const included = ((r.alwaysIncluded as { text?: unknown }[] | undefined) ?? []).map((i) => loc(i.text, lang)).filter(Boolean);
  const knowledge = ((r.knowledge as { q?: unknown; a?: unknown }[] | undefined) ?? [])
    .map((k) => ({ q: loc(k.q, lang), a: loc(k.a, lang) }))
    .filter((k) => k.q && k.a);

  return {
    ...D,
    eventTypes: D.eventTypes.map((e) => ({ ...e, value: pick(events[e.key], e.value) })),
    presets,
    teaser: { ...D.teaser, groups, alwaysIncluded: included.length ? included : D.teaser.alwaysIncluded },
    speed,
    lic,
    knowledge: knowledge.length ? knowledge : D.knowledge,
    budgetBrackets,
    pricing,
  };
}
