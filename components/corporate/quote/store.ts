"use client";
/* Quote state shared by the quote teaser (#quote) and the builder (#qm): the
   form answers (by option key), the two range models (guests, budget) that
   several sliders view, the options saved on the teaser and the sent flag.
   One store per CorpProvider (keyed by its quote bridge). Pure helpers turn the
   state into the answer texts the design shows and sends. */
import { useSyncExternalStore } from "react";
import { useCorp } from "../state/CorpProvider";
import type { PresetKey, QuoteContent } from "../content/quote";
import type { QuoteBridge, QuoteRows } from "../state/quote-bridge";
import { store as ls } from "../lib/util";
import { rangeMax, type PricingInput } from "./pricing";

export type RangeState = { a: number; b: number; off: boolean; touched: boolean };
export type RangeId = "gst" | "bud";

export type QuoteForm = {
  pname: string;
  role: string;
  company: string;
  email: string;
  phone: string;
  event: string;
  date: string;
  loc: string;
  notes: string;
  /** Honeypot. */
  hp: string;
  agency: boolean;
  abroad: boolean;
  /** Event type key ("" = none). */
  type: string;
  days: number;
  /** Coverage hours per day. */
  hours: number;
  medium: string;
  extras: string[];
  rush: string[];
  speed: string;
  lic: string;
  credit: string;
};

export type Saved = Partial<Record<PresetKey, 0 | 1>>;

export type QuoteState = {
  form: QuoteForm;
  ranges: Record<RangeId, RangeState>;
  saved: Saved;
  sent: boolean;
};

/** Fields whose change re-saves the teaser presets (savFromForm). */
export const PRESET_FIELDS = ["rush", "speed", "lic", "credit", "extras", "medium"] as const;
export const SAV_KEY = "mw6-sav";
export const TYPE_KEY = "mw13-ty";

export function initialForm(c: QuoteContent): QuoteForm {
  return {
    pname: "",
    role: "",
    company: "",
    email: "",
    phone: "",
    event: "",
    date: "",
    loc: "",
    notes: "",
    hp: "",
    agency: false,
    abroad: false,
    type: "",
    days: 1,
    hours: c.hours.initial,
    medium: c.medium[0].key,
    extras: [],
    rush: [],
    speed: c.speed[0].key,
    lic: c.lic[0].key,
    credit: c.credit[0].key,
  };
}

export function initialRange(c: QuoteContent, id: RangeId): RangeState {
  const cfg = id === "gst" ? c.guests : c.budget;
  return { a: cfg.values.indexOf(cfg.initial[0]), b: cfg.values.indexOf(cfg.initial[1]), off: false, touched: false };
}

export function initialState(c: QuoteContent): QuoteState {
  return { form: initialForm(c), ranges: { gst: initialRange(c, "gst"), bud: initialRange(c, "bud") }, saved: {}, sent: false };
}

/* ---------- presets (teaser ⇄ builder) ---------- */

type FormChoice = Pick<QuoteForm, (typeof PRESET_FIELDS)[number]>;
/** Default answer of a radio field when a saved preset is removed. */
const radioDefault = (c: QuoteContent, f: "speed" | "lic" | "credit" | "medium") => c[f][0].key;
const exists = (c: QuoteContent, f: (typeof PRESET_FIELDS)[number], k: string) => (c[f] as { key: string }[]).some((o) => o.key === k);
const isChecked = (form: FormChoice, f: (typeof PRESET_FIELDS)[number], k: string) => {
  const v = form[f];
  return Array.isArray(v) ? v.includes(k) : v === k;
};

/** Saved teaser presets → builder answers (the design's applySaved). */
export function applySaved(form: QuoteForm, saved: Saved, c: QuoteContent): QuoteForm {
  const f = { ...form, extras: [...form.extras], rush: [...form.rush] };
  for (const k of Object.keys(c.presets) as PresetKey[]) {
    const { field, option } = c.presets[k];
    if (!exists(c, field, option)) continue;
    if (field === "extras" || field === "rush") {
      const list = c[field].map((o) => o.key);
      const on = new Set(f[field]);
      if (saved[k]) on.add(option);
      else on.delete(option);
      f[field] = list.filter((x) => on.has(x));
    } else if (saved[k]) f[field] = option;
    else if (f[field] === option) f[field] = radioDefault(c, field);
  }
  return f;
}

/** Builder answers → saved teaser presets (the design's savFromForm). */
export function savedFromForm(form: QuoteForm, saved: Saved, c: QuoteContent): Saved {
  const s: Saved = { ...saved };
  for (const k of Object.keys(c.presets) as PresetKey[]) {
    const { field, option } = c.presets[k];
    if (exists(c, field, option)) s[k] = isChecked(form, field, option) ? 1 : 0;
  }
  return s;
}

export const savedKeys = (saved: Saved, c: QuoteContent) => (Object.keys(c.presets) as PresetKey[]).filter((k) => saved[k]);

/* ---------- answer texts ---------- */

const eu = (n: number) => "€" + n.toLocaleString("en-GB");
const kk = (n: number) => (n >= 1000 ? "€" + (n / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 }) + "K" : "€" + n);

export const rangeText = {
  /** Budget, long form: "€1,500 – €3,000". */
  budFull: (c: QuoteContent, a: number, b: number) => eu(c.budget.values[a]) + " – " + eu(c.budget.values[b]) + (b === c.budget.values.length - 1 ? "+" : ""),
  budShort: (c: QuoteContent, a: number, b: number) => kk(c.budget.values[a]) + "–" + kk(c.budget.values[b]) + (b === c.budget.values.length - 1 ? "+" : ""),
  gstFull: (c: QuoteContent, a: number, b: number) => c.guests.values[a] + " – " + c.guests.values[b] + (b === c.guests.values.length - 1 ? "+" : "") + " guests",
  gstShort: (c: QuoteContent, a: number, b: number) => c.guests.values[a] + "–" + c.guests.values[b] + (b === c.guests.values.length - 1 ? "+" : ""),
};

/** Budget answer: "€1,500 – €3,000" or "Not sure yet". */
export const budgetValue = (s: QuoteState, c: QuoteContent) => (s.ranges.bud.off ? c.budget.offLabel : rangeText.budFull(c, s.ranges.bud.a, s.ranges.bud.b));
/** Guests answer: "150–250" or "" (not sure). */
export const guestsValue = (s: QuoteState, c: QuoteContent) => (s.ranges.gst.off ? "" : rangeText.gstShort(c, s.ranges.gst.a, s.ranges.gst.b));

const valueOf = (list: { key: string; value: string }[], k: string) => list.find((o) => o.key === k)?.value ?? "";
const valuesOf = (list: { key: string; value: string }[], keys: string[]) => list.filter((o) => keys.includes(o.key)).map((o) => o.value);

export type Answers = {
  type: string;
  event: string;
  date: string;
  dateOk: boolean;
  loc: string;
  abroad: boolean;
  days: number;
  hours: number;
  medium: string;
  mediumName: string;
  extras: string;
  rushList: string[];
  speed: string;
  lic: string;
  credit: string;
  budget: string;
  pname: string;
  role: string;
  guests: string;
  company: string;
  email: string;
  phone: string;
  agency: boolean;
  notes: string;
};

/** The answers as texts (the design's state()). */
export function answers(s: QuoteState, c: QuoteContent, today = todayBXL()): Answers {
  const f = s.form;
  const date = f.date.trim();
  return {
    type: valueOf(c.eventTypes, f.type),
    event: f.event.trim(),
    date,
    dateOk: !dateMsg(date, today),
    loc: f.loc.trim(),
    abroad: f.abroad,
    days: f.days,
    hours: f.hours,
    medium: valueOf(c.medium, f.medium),
    mediumName: c.medium.find((m) => m.key === f.medium)?.name ?? "",
    extras: valuesOf(c.extras, f.extras).join(", "),
    rushList: valuesOf(c.rush, f.rush),
    speed: valueOf(c.speed, f.speed),
    lic: valueOf(c.lic, f.lic),
    credit: valueOf(c.credit, f.credit),
    budget: budgetValue(s, c),
    pname: f.pname.trim(),
    role: f.role.trim(),
    guests: guestsValue(s, c),
    company: f.company.trim(),
    email: f.email.trim(),
    phone: f.phone.trim(),
    agency: f.agency,
    notes: f.notes.trim(),
  };
}

/** Form values by field name, as the request sends them (the design's val(name)). */
export function fieldValues(s: QuoteState, c: QuoteContent): Record<string, string> {
  const o = answers(s, c);
  return {
    pname: o.pname,
    company: o.company,
    role: o.role,
    agency: o.agency ? "Yes" : "",
    email: o.email,
    phone: o.phone,
    type: o.type,
    event: o.event,
    date: o.date,
    loc: o.loc,
    abroad: o.abroad ? "yes" : "",
    guests: o.guests,
    hours: "custom",
    chrs: String(o.hours),
    budget: o.budget,
    medium: o.medium,
    speed: o.speed,
    rush: o.rushList.join(", "),
    lic: o.lic,
    credit: o.credit,
    extras: o.extras,
    notes: o.notes,
  };
}

export function pricingInput(s: QuoteState, c: QuoteContent): PricingInput {
  const f = s.form;
  return {
    days: f.days,
    hours: f.hours,
    medium: f.medium,
    rush: f.rush,
    speed: f.speed,
    lic: f.lic,
    credit: f.credit,
    abroad: f.abroad,
    budgetMax: rangeMax(c, s.ranges.bud.b, s.ranges.bud.off),
  };
}

/* ---------- date ---------- */

const DATE_T = {
  empty: "Add a date, even a rough one.",
  format: "Use the format DD/MM/YYYY, for example 22/02/2027.",
  invalid: "This date doesn’t exist. Check the day and the month.",
  past: "This date has already passed. Choose today or a later date.",
};
export const DATE_EMPTY = DATE_T.empty;

/** Today in Brussels, "YYYY-MM-DD". */
export const todayBXL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** Validation message for a DD/MM/YYYY date ("" = fine). */
export function dateMsg(v: string, today = todayBXL()): string {
  v = v.trim();
  if (!v) return DATE_T.empty;
  const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return DATE_T.format;
  const D = +m[1];
  const Mo = +m[2];
  const Y = +m[3];
  const dt = new Date(Date.UTC(Y, Mo - 1, D));
  if (dt.getUTCDate() !== D || dt.getUTCMonth() !== Mo - 1) return DATE_T.invalid;
  if (`${m[3]}-${m[2]}-${m[1]}` < today) return DATE_T.past;
  return "";
}

/** Digits → "DD/MM/YYYY" while typing. */
export function formatDateInput(v: string) {
  const dg = v.replace(/\D/g, "").slice(0, 8);
  let o = dg.slice(0, 2);
  if (dg.length > 2) o += "/" + dg.slice(2, 4);
  if (dg.length > 4) o += "/" + dg.slice(4);
  return o;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------- live contact ticket + call message ---------- */

const ROWS_T = {
  you: "You",
  event: "The event",
  scope: "Scope",
  turnaround: "Turnaround",
  usage: "Usage",
  notes: "Notes",
  hoursADay: " hours a day",
  aClient: "A client",
  abroadYes: "Yes, travel day added",
};

/** Everything filled in so far, per section (the design's rows()). */
export function quoteRows(s: QuoteState, c: QuoteContent): QuoteRows {
  const o = answers(s, c);
  const T = ROWS_T;
  const hrs = o.hours + T.hoursADay;
  const nt = o.notes;
  return [
    [
      T.you,
      [
        ["Name", o.pname],
        ["Role", o.role],
        ["Company", o.company],
        ["On behalf of", o.agency ? T.aClient : ""],
        ["E-mail", o.email],
        ["Phone", o.phone],
      ],
    ],
    [
      T.event,
      [
        ["Type", o.type],
        ["Event name", o.event],
        ["Date", o.date],
        ["Location", o.loc],
        ["Abroad", o.abroad ? T.abroadYes : ""],
        ["Guests", o.guests],
        ["Budget", o.budget],
      ],
    ],
    [
      T.scope,
      [
        ["Coverage", [o.days ? o.days + (o.days > 1 ? " days" : " day") : "", hrs].filter(Boolean).join(" · ")],
        ["Capture", o.mediumName],
        ["Deliverables", o.extras],
      ],
    ],
    [
      T.turnaround,
      [
        ["Hero rushes", o.rushList.join(" · ")],
        ["Full gallery", o.speed],
      ],
    ],
    [
      T.usage,
      [
        ["Licence", o.lic],
        ["Credit", o.credit],
      ],
    ],
    [T.notes, [["Anything else", nt.length > 90 ? nt.slice(0, 88).trim() + "…" : nt]]],
  ];
}

/** Pre-filled WhatsApp / e-mail message (the design's callMsg()). */
export function callMessage(s: QuoteState, c: QuoteContent): string {
  const o = answers(s, c);
  const L = ["Hi Milo, I'd like to plan a short call about an event."];
  const det: string[] = [];
  if (o.type) det.push("Type: " + o.type);
  if (o.event) det.push("Event: " + o.event);
  if (o.date && o.dateOk) det.push("Date: " + o.date);
  if (o.loc) det.push("Location: " + o.loc);
  if (o.type) det.push("Duration: " + o.days + " × " + o.hours + " hours");
  const sv = savedKeys(s.saved, c).map((k) => c.presets[k].name);
  if (sv.length) det.push("Options: " + sv.join(", "));
  if (o.budget) det.push("Budget: " + o.budget);
  if (o.company) det.push("Company: " + o.company);
  if (det.length) L.push("", "What I have so far:", ...det.map((x) => "- " + x));
  if (o.pname) L.push("", o.pname);
  return L.join("\n");
}

/* ---------- store ---------- */

export type QuoteStore = {
  get: () => QuoteState;
  set: (fn: (s: QuoteState) => QuoteState) => void;
  subscribe: (fn: () => void) => () => void;
  /** Reads the saved presets / event type from this device once (after hydration). */
  load: () => void;
  content: QuoteContent;
};

function createStore(c: QuoteContent): QuoteStore {
  let s = initialState(c);
  let loaded = false;
  const subs = new Set<() => void>();
  const st: QuoteStore = {
    content: c,
    get: () => s,
    set: (fn) => {
      const n = fn(s);
      if (n === s) return;
      if (n.saved !== s.saved) ls.set(SAV_KEY, JSON.stringify(n.saved));
      s = n;
      subs.forEach((f) => f());
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    load: () => {
      if (loaded) return;
      loaded = true;
      let saved: Saved = {};
      try {
        saved = (JSON.parse(ls.get(SAV_KEY) || "{}") as Saved) || {};
      } catch {
        saved = {};
      }
      const ty = ls.get(TYPE_KEY);
      const type = ty ? (c.eventTypes.find((t) => t.value === ty || t.key === ty)?.key ?? "") : "";
      st.set((x) => ({ ...x, saved, form: type ? { ...x.form, type } : x.form }));
    },
  };
  return st;
}

const stores = new WeakMap<QuoteBridge, QuoteStore>();
/** The quote store of this page (one per CorpProvider). */
export function quoteStoreFor(bridge: QuoteBridge, c: QuoteContent): QuoteStore {
  let st = stores.get(bridge);
  if (!st) {
    st = createStore(c);
    stores.set(bridge, st);
  }
  return st;
}

/** The quote store of this page. */
export function useQuoteStore(): QuoteStore {
  const { quote, content } = useCorp();
  return quoteStoreFor(quote, content.quote);
}

export function useQuoteState(st: QuoteStore): QuoteState {
  return useSyncExternalStore(st.subscribe, st.get, st.get);
}

/* ---------- actions ---------- */

/** Sets a choice field; preset fields re-save the teaser presets, the type is remembered on this device. */
export function setChoice<K extends keyof QuoteForm>(st: QuoteStore, k: K, v: QuoteForm[K]) {
  const c = st.content;
  st.set((s) => {
    const form = { ...s.form, [k]: v };
    const saved = (PRESET_FIELDS as readonly string[]).includes(k) ? savedFromForm(form, s.saved, c) : s.saved;
    return { ...s, form, saved };
  });
  if (k === "type") ls.set(TYPE_KEY, valueOf(c.eventTypes, v as string));
}

/** Teaser: save / unsave a preset (saving one of an exclusive pair unsaves the other). */
export function togglePreset(st: QuoteStore, k: PresetKey): boolean {
  const c = st.content;
  let on = false;
  st.set((s) => {
    const saved: Saved = { ...s.saved, [k]: s.saved[k] ? 0 : 1 };
    on = !!saved[k];
    const x = c.exclusive[k];
    if (on && x) saved[x] = 0;
    return { ...s, saved };
  });
  return on;
}

export function setRange(st: QuoteStore, id: RangeId, patch: Partial<RangeState>) {
  st.set((s) => {
    const r = { ...s.ranges[id], ...patch };
    const o = s.ranges[id];
    if (r.a === o.a && r.b === o.b && r.off === o.off && r.touched === o.touched) return s;
    return { ...s, ranges: { ...s.ranges, [id]: r } };
  });
}

/** Number of teaser answers given (type, guests, budget, coverage, turnaround, usage). */
export function teaserProgress(s: QuoteState, c: QuoteContent) {
  const groups: Record<string, PresetKey[]> = {};
  for (const g of c.teaser.groups) groups[g.key] = g.cards.map((x) => x.pre);
  const has: Record<string, boolean> = { type: !!s.form.type, gst: s.ranges.gst.touched, bud: s.ranges.bud.touched };
  for (const k of Object.keys(groups)) has[k] = groups[k].some((p) => s.saved[p]);
  const n = Object.values(has).filter(Boolean).length;
  return { has, n, groups };
}

/** Track positions of a range's steps (budget: log scale; guests: log to 250, then linear). */
export function rangePositions(c: QuoteContent, id: RangeId): number[] {
  if (id === "bud") {
    const v = c.budget.values;
    return v.map((x) => Math.log(x / v[0]) / Math.log(v[v.length - 1] / v[0]));
  }
  const v = c.guests.values;
  const knee = 250;
  const max = v[v.length - 1];
  return v.map((x) => (x <= knee ? (0.5 * Math.log(x / v[0])) / Math.log(knee / v[0]) : 0.5 + (0.5 * (x - knee)) / (max - knee)));
}
