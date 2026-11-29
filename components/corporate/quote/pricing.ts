/* Quote pricing: pure functions, no DOM (ported from the design's ticket()/verdict()).
   Everything is driven by QuoteContent values: day rate, material, surcharges,
   licence and waiver factors are looked up by option key. */
import type { QuoteContent } from "../content/quote";

export type PricingInput = {
  days: number;
  /** Hours on site per day (coverage slider). */
  hours: number;
  /** Medium option key (photo / video / both). */
  medium: string;
  /** Hero-rush option keys. */
  rush: string[];
  /** Turnaround option key. */
  speed: string;
  /** Licence option key. */
  lic: string;
  /** Credit option key. */
  credit: string;
  abroad: boolean;
  /** Upper limit of the chosen budget (€); null = none chosen / not sure. */
  budgetMax: number | null;
};

export type VerdictKind = "" | "ok" | "mid" | "far";

export type Estimate = {
  days: number;
  /** Day-rate factor of one day (hours / 8). */
  factor: number;
  photo: boolean;
  video: boolean;
  /** Photo lines. */
  pCov: number;
  pEq: number;
  pPost: number;
  pR1: number;
  pR2: number;
  rush1: boolean;
  rush2: boolean;
  /** Turnaround surcharge (photo only) and its option key ("" when it does not apply). */
  speedPrice: number;
  speedKey: string;
  pSub: number;
  /** Video lines. */
  vCov: number;
  vEq: number;
  vSub: number;
  /** Abroad. */
  trv: number;
  prep: number;
  /** Licence / waiver factors and amounts. */
  licFactor: number;
  waiver: boolean;
  waiverFactor: number;
  pL: number;
  pW: number;
  vL: number;
  vW: number;
  total: number;
  /** "Projects like this" range, rounded to €100. */
  lo: number;
  hi: number;
  verdict: VerdictKind;
};

/** Coverage hours, clamped like the design (1–16, whole hours; 6 when missing). */
export const clampHours = (h: number) => Math.max(1, Math.min(16, Math.round(+h || 6)));
export const hoursFactor = (h: number) => clampHours(h) / 8;

/** Budget check: is the estimate within reach of the budget's upper limit? */
export function verdict(total: number, budgetMax: number | null): VerdictKind {
  if (budgetMax == null) return "";
  const ref = total * 0.85;
  if (ref <= budgetMax) return "ok";
  if (ref <= budgetMax * 1.3) return "mid";
  return "far";
}

/** Upper limit of a budget answer text (legacy brackets, "€1,500 – €3,000", "Not sure yet"). */
export function budgetMaxOf(value: string, c: QuoteContent): number | null {
  if (!value || value === c.budget.offLabel) return null;
  if (value === "Unlimited budget") return 1e9;
  const b = c.budgetBrackets.find((x) => x.value === value);
  if (b) return b.max;
  return +value.replace(/\D/g, "") || 1e9;
}

/** Upper limit of a budget range (indices into c.budget.values); top end = unlimited. */
export function rangeMax(c: QuoteContent, b: number, off: boolean): number | null {
  if (off) return null;
  return b === c.budget.values.length - 1 ? 1e9 : c.budget.values[b];
}

export function estimate(o: PricingInput, c: QuoteContent): Estimate {
  const { dayRate, material, rushPerDay, travel, prep: prepDays } = c.pricing;
  const d = o.days;
  const f = hoursFactor(o.hours);
  const med = c.medium.find((m) => m.key === o.medium) ?? c.medium[0];
  const ph = med.photo;
  const vi = med.video;
  const cov = d * f * dayRate;
  const eq = d * material;
  const rush1 = ph && o.rush.includes(c.rush[0].key);
  const rush2 = ph && o.rush.includes(c.rush[1].key);
  const pCov = ph ? cov : 0;
  const pEq = ph ? eq : 0;
  const pPost = ph ? cov : 0;
  const pR1 = rush1 ? rushPerDay * d : 0;
  const pR2 = rush2 ? rushPerDay * d : 0;
  const sp = c.speed.find((s) => s.key === o.speed);
  const speedPrice = ph && sp ? sp.price : 0;
  const pSub = pCov + pEq + pPost + pR1 + pR2 + speedPrice;
  const vCov = vi ? cov : 0;
  const vEq = vi ? eq : 0;
  const vSub = vCov + vEq;
  const trv = o.abroad ? dayRate * travel : 0;
  const prep = o.abroad ? dayRate * prepDays : 0;
  const lic = c.lic.find((l) => l.key === o.lic);
  const licFactor = lic?.factor ?? 0;
  const waiver = o.credit === c.credit[1].key;
  const waiverFactor = waiver ? (lic?.waiver ?? 0.2) : 0;
  const pL = pSub * licFactor;
  const pW = pSub * waiverFactor;
  const vL = vSub * licFactor;
  const vW = vSub * waiverFactor;
  const total = trv + prep + pSub + vSub + pL + pW + vL + vW;
  return {
    days: d,
    factor: f,
    photo: ph,
    video: vi,
    pCov,
    pEq,
    pPost,
    pR1,
    pR2,
    rush1,
    rush2,
    speedPrice,
    speedKey: ph && sp && sp.price ? sp.key : "",
    pSub,
    vCov,
    vEq,
    vSub,
    trv,
    prep,
    licFactor,
    waiver,
    waiverFactor,
    pL,
    pW,
    vL,
    vW,
    total,
    lo: Math.floor((total * 0.8) / 100) * 100,
    hi: Math.ceil((total * 1.1) / 100) * 100,
    verdict: verdict(total, o.budgetMax),
  };
}

/** Euro amount as the ticket prints it: "1.400,00" (nl-BE). */
export const amt = (n: number) => n.toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Whole-euro amount: "1.400". */
export const amt0 = (n: number) => amt(n).replace(",00", "");
