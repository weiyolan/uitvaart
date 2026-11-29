"use client";
/* eslint-disable @next/next/no-img-element -- example photos are plain <img>, as in the design */
/* Quote builder overlay (#qm): four steps (you & the event, scope, turnaround,
   usage), a live receipt (#rcpt) that prices every answer, a live contact
   ticket, and a sent state that prints two order labels. Options saved on the
   quote teaser are applied when it opens. State: quote/store.ts (shared with
   the teaser); prices: quote/pricing.ts. Acts: openQuote(preset?, step?), closeQuote(). */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useCorp, useCorpAction } from "../state/CorpProvider";
import { RequestTicket } from "../sections/Contact";
import { Arrow } from "../ui/Arrow";
import { isMob, pad, prefersReducedMotion } from "../lib/util";
import type { PresetKey, QuoteContent } from "../content/quote";
import { amt0, estimate } from "../quote/pricing";
import { submitQuote } from "../quote/submit";
import {
  DATE_EMPTY,
  EMAIL_RE,
  answers as toAnswers,
  applySaved,
  callMessage,
  dateMsg,
  fieldValues,
  formatDateInput,
  initialState,
  pricingInput,
  quoteRows,
  setChoice,
  useQuoteState,
  type QuoteForm,
  useQuoteStore,
} from "../quote/store";
import { CanvasSlider } from "./quote/CanvasSlider";
import { QuoteRange } from "./quote/QuoteRange";
import { Receipt } from "./quote/Receipt";
import { ChoicePop, type PopOption } from "./quote/ChoicePop";
import { OrderIntro, OrderStage, S4Info, orderDate, orderNo, type Info, type Order } from "./quote/Parts";
import { tear } from "./quote/tear";
import type { SlColors } from "./quote/slider-core";

const T = {
  wm: "Milo Weiler",
  wmSub: "Quote builder",
  startOver: "Start over",
  armed: "Click again to clear everything",
  close: "Close ×",
  steps: ["01 You & the event", "02 Scope", "03 Turnaround", "04 Usage & notes"],
  s1: { h: ["About you and ", "the event"], p: "Rough answers are fine. I'll ask about anything that's still open." },
  s2: { h: ["What should ", "I capture?"], p: "Choose the medium, then the deliverables you're looking for." },
  s3: { h: ["How fast do you ", "need them?"], p: "First the same-evening highlights, then when the full gallery arrives." },
  s4: {
    h: ["Where will the images ", "be used?"],
    p: "Choose the description that matches how you’ll use the images. The licence follows from your answer, and you can still upgrade after delivery.",
  },
  grp: { general: " General details", budget: " Budget", event: " The event", notes: "Notes" },
  optional: "Optional",
  f: {
    pname: ["Your name", "I'd like to know who I'm writing to."],
    role: ["Your role ", "Event manager"],
    company: ["Company", "Add your company or agency."],
    email: ["E-mail", "Add a valid e-mail address."],
    phone: "Phone ",
    event: ["Event name ", "Client Summit 2027"],
    date: ["Date ", "DD/MM/YYYY · an estimate is fine", "DD/MM/YYYY"],
    loc: ["City or venue", "Square, Brussels", "Where does it take place?"],
    agency: "I'm booking on behalf of a client",
    abroad: ["The event is outside Belgium", "travel day added"],
    budget: ["Budget you'd like to stay within ", "Excl. VAT"],
    type: ["Type of event", "Choose the option that fits best."],
    days: ["Days", "Fewer days", "More days"],
    hours: ["Coverage per day", "Coverage per day"],
    guests: "Expected guests ",
    medium: "Medium",
    extras: ["What are you looking for? ", "Deliverables · click an option or the i to see what it includes"],
    scope: ["Extra scope ", "Add-ons outside the documentary coverage · priced in your final quotation"],
    rush: ["Hero rushes ", "Same evening · 30 images per package, per day"],
    speed: "Full gallery",
    use: ["Use ", "Licence · a percentage of the production subtotal"],
    useSlide: ["Use ", "Slide to the licence you need · a percentage of the production subtotal"],
    credit: "Photo credit",
    creditSlide: ["Photo credit ", "Slide right to publish without credit · the surcharge follows your licence"],
    why: [
      "Why can’t I choose the percentage?",
      "The surcharge for publishing without credit depends on how widely you use the photos. The wider they reach without my name, the higher the percentage, so the licence you chose sets it for you.",
    ],
    hint: "By default, every published image carries a small credit, “© Milo Weiler”, for example in the caption or in the corner of a post.",
    noCredit: "No credit",
    notes: ["Anything else? ", "Schedule, must-have shots, brand guidelines…"],
  },
  example: "Example from a past event",
  exampleTodo: "Example to add",
  kn: "Good to know",
  wt: {
    aria: "Attribution waiver tiers",
    h: "Attribution waiver · set automatically by your licence",
    p: "Also a percentage of the production subtotal. The waiver removes the credit, not my copyright, and it doesn’t carry over automatically if you upgrade the licence later.",
  },
  done: { k: "Request sent", h: ["Your order is being ", "processed", "."], lead: "I’ve received your request and I’m now preparing your quote based on the choices you made.", there: "there" },
  back: "← Back",
  cont: "Continue ",
  send: "Send to Milo ",
  ticket: "Your ticket",
  fill: "Fill in step 1",
  rnote: "Your ticket updates as you fill in the steps",
  added: "Added to your ticket: ",
  cleared: "Quote builder · everything is cleared",
  wvTicks: ["Credit", "+20%", "+40%", "+60%"],
  withCredit: { v: "With credit", k: "© Milo Weiler · no extra cost" },
  without: (p: number, n: string) => ({ v: "Without credit", k: `+${p}% with the ${n} licence` }),
};

type Bad = Partial<Record<"pname" | "company" | "email" | "type" | "date" | "loc", boolean>>;

/** Field → receipt row (the design's tid()). */
function tid(i: HTMLInputElement | HTMLTextAreaElement, c: QuoteContent): string | undefined {
  const n = i.name;
  const v = i.value;
  if (n === "medium") return v === "photo" ? "ph" : "vid";
  if (n === "extras") return c.extras.find((x) => x.value === v)?.rid;
  if (n === "rush") return v === c.rush[0].value ? "r1" : "r2";
  return (
    { type: "type", event: "event", date: "date", loc: "loc", abroad: "trv", hours: "ph", days: "ph", speed: "gal", lic: "lic", credit: "wv", budget: "bud", pname: "pn", role: "ro", guests: "gst", company: "co", email: "em", agency: "ag" } as Record<
      string,
      string
    >
  )[n];
}

/** Licence slider index / waiver tier of a licence key. */
const licIndex = (c: QuoteContent, lic: string) => Math.max(0, c.licSlider.indexOf(lic));
const tierOf = (c: QuoteContent, lic: string) => Math.max(1, licIndex(c, lic));

/** Chip label: text + optional small, then the receipt-group tag. */
function Opt({ label, small, tag }: { label: ReactNode; small?: string; tag?: [string, string?] }) {
  return (
    <>
      {small ? (
        <>
          {typeof label === "string" ? label + " " : label}
          <small>{small}</small>
        </>
      ) : (
        label
      )}
      {tag && (
        <i className="pt2 mono">
          <span>{"→ " + tag[0]}</span>
          {tag[1]}
        </i>
      )}
    </>
  );
}

export function QuoteBuilder() {
  const corp = useCorp();
  const { content, sound, toast, lenis, setMenu, quote: bridge, rootEl } = corp;
  const c = content.quote;
  const st = useQuoteStore();
  const s = useQuoteState(st);
  const f = s.form;

  const [open, setOpen] = useState(false);
  const [everOpen, setEverOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [bad, setBad] = useState<Bad>({});
  const [dateErr, setDateErr] = useState(DATE_EMPTY);
  const [infoOpen, setInfoOpen] = useState<Record<string, boolean>>({});
  const [hl, setHl] = useState<string | null>(null);
  const [arm, setArm] = useState(false);
  const [resetN, setResetN] = useState(0);
  const [stamp, setStamp] = useState({ ref: "Q2026-", d: "", t: "" });
  const [s4li, setS4li] = useState<{ info: Info; from: number; seq: number; dim: boolean }>(() => ({ info: c.lic[0].info, from: 0, seq: 0, dim: false }));
  const [wv, setWv] = useState<{ key: string; on: boolean; info: Info; from: number; seq: number; p: number }>(() => {
    const info = waiverInfo(c, 1);
    return { key: "1|false", on: false, info, from: 0, seq: 0, p: info.p };
  });
  const [order, setOrder] = useState<{ order: Order; phase: number; inRwrap: boolean; top?: number; tearing: boolean } | null>(null);

  const qm = useRef<HTMLDivElement>(null);
  const qfRef = useRef<HTMLDivElement>(null);
  const qtop = useRef<HTMLDivElement>(null);
  const qsn = useRef<HTMLDivElement>(null);
  const qd = useRef<HTMLDivElement>(null);
  const qdh = useRef<HTMLButtonElement>(null);
  const rwrap = useRef<HTMLDivElement>(null);
  const rsh = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const kn = useRef<HTMLDivElement>(null);
  const rcEl = useRef<HTMLDivElement | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => void timers.current.push(setTimeout(fn, ms)), []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const o = useMemo(() => toAnswers(s, c), [s, c]);
  const est = useMemo(() => estimate(pricingInput(s, c), c), [s, c]);
  const rows = useMemo(() => quoteRows(s, c), [s, c]);
  const qdhv = o.type ? `FROM €${amt0(est.lo)}` : T.fill;

  // Quote request number + print time: client only (random / clock).
  useLayoutEffect(() => {
    const now = new Date();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random / clock values must not differ between server and client render
    setStamp({
      ref: "Q2026-" + String(Math.floor(Math.random() * 900) + 100),
      d: now.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Brussels" }),
      t: new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit" }).format(now),
    });
  }, []);

  // Bridge: what the rest of the page shows of the quote.
  useEffect(() => bridge.set({ rows, callMessage: callMessage(s, c) }), [bridge, rows, s, c]);

  /* ---------- receipt: fit, tear, scroll to a changed row ---------- */
  const rcFit = useCallback(() => {
    const w = rsh.current;
    if (!w) return;
    if (isMob() || !qm.current?.classList.contains("on")) {
      w.style.transform = "";
      return;
    }
    requestAnimationFrame(() => {
      w.style.transform = "";
      const ah = (qd.current?.clientHeight ?? 0) - (slot.current?.offsetHeight ?? 0) - 70;
      const aw = (rwrap.current?.clientWidth ?? 0) - 30;
      const h = w.offsetHeight;
      const wd = w.offsetWidth;
      const k = Math.min(1, ah / h, aw / wd);
      w.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : "";
      w.style.marginBottom = k < 1 ? (-(h * (1 - k))).toFixed(0) + "px" : "";
    });
  }, []);
  const scrollQdTo = useCallback((el: HTMLElement | null) => {
    const q = qd.current;
    if (!el || !q || isMob()) return;
    const r = el.getBoundingClientRect();
    const b = q.getBoundingClientRect();
    if (r.top < b.top + 80 || r.bottom > b.bottom - 60) q.scrollTo({ top: q.scrollTop + r.top - b.top - b.height * 0.4, behavior: "smooth" });
  }, []);
  const onPaint = useCallback(
    (rc: HTMLDivElement, first: HTMLElement | null) => {
      rcEl.current = rc;
      // The design rebuilt the ticket on every change, which dropped the hover highlight.
      setHl(null);
      tear(rc);
      rcFit();
      if (first && qm.current?.classList.contains("on")) scrollQdTo(first);
    },
    [rcFit, scrollQdTo],
  );
  useEffect(() => {
    const f = () => setTimeout(rcFit, 80);
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, [rcFit]);

  // Hover / focus a field → light up its receipt rows.
  const hlTo = (id: string | null | undefined) => {
    setHl(id ?? null);
    if (id)
      requestAnimationFrame(() => {
        const first = rcEl.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
        scrollQdTo(first ?? null);
      });
  };
  const onFormOver = (e: React.MouseEvent) => {
    const l = (e.target as Element).closest("label,.fld");
    if (!l) return;
    const i = l.matches("label") ? l.querySelector("input") : l.querySelector<HTMLInputElement | HTMLElement>("input,.stp");
    if (!i) return;
    const id = i.classList.contains("stp") ? "ph" : tid(i as HTMLInputElement, c);
    if (id !== hl) hlTo(id);
  };
  const onFormFocus = (e: React.FocusEvent) => {
    const t = e.target as HTMLInputElement;
    if (t.name) hlTo(tid(t, c));
  };

  /* ---------- fields ---------- */
  const set = <K extends keyof QuoteForm>(k: K, v: QuoteForm[K]) => setChoice(st, k, v);
  const clearBad = (k: keyof Bad) => setBad((b) => (b[k] ? { ...b, [k]: false } : b));
  const text = (k: "pname" | "role" | "company" | "email" | "phone" | "event" | "loc" | "notes", badKey?: keyof Bad) => ({
    name: k,
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      set(k, e.target.value);
      if (badKey) clearBad(badKey);
    },
  });
  const dateShow = (force: boolean, v = f.date) => {
    const msg = dateMsg(v);
    const full = v.length === 10;
    setDateErr(msg || DATE_EMPTY);
    setBad((b) => ({ ...b, date: !!(msg && (force || full)) }));
    return !msg;
  };
  const xOpen = (key: string, on: boolean) => setInfoOpen((x) => ({ ...x, [key]: on }));
  const toggleList = (k: "extras" | "rush", key: string, on: boolean) => {
    const list = (k === "extras" ? c.extras : c.rush).map((x) => x.key);
    const cur = new Set(f[k]);
    if (on) cur.add(key);
    else cur.delete(key);
    set(k, list.filter((x) => cur.has(x)));
  };
  const setDays = (d: number) => {
    const days = Math.min(c.pricing.maxDays, Math.max(1, d));
    st.set((x) => {
      const nd = c.speed.find((sp) => sp.oneDay)?.key;
      const speed = days > 1 && x.form.speed === nd ? c.speed[0].key : x.form.speed;
      return { ...x, form: { ...x.form, days, speed } };
    });
  };

  // Waiver info card: follows the licence tier while credit is waived (the design's wvPaint).
  const wvPaint = (force = false) => {
    const fm = st.get().form;
    const t = tierOf(c, fm.lic);
    const on = fm.credit === c.credit[1].key;
    const key = t + "|" + on;
    setWv((w) => {
      if (!force && key === w.key) return w;
      const info = waiverInfo(c, t);
      return { key, on, info, from: on && !w.on ? 0 : w.p, seq: w.seq + 1, p: info.p };
    });
  };

  /* ---------- steps ---------- */
  const check = (n: number) => {
    if (n !== 1) return true;
    const b: Bad = {
      pname: !f.pname.trim(),
      company: !f.company.trim(),
      email: !EMAIL_RE.test(f.email.trim()),
      type: !f.type,
      loc: !f.loc.trim(),
    };
    setBad((x) => ({ ...x, ...b }));
    const dOk = dateShow(true);
    return !Object.values(b).some(Boolean) && dOk;
  };
  const goStep = (n: number) => {
    setStep(n);
    if (qfRef.current) qfRef.current.scrollTop = 0;
  };
  const sendNow = () => {
    st.set((x) => ({ ...x, sent: true }));
    setTimeout(() => corp.resize(), 300);
    const snap = st.get();
    submitQuote(fieldValues(snap, c), { estimate: qdhv, hp: snap.form.hp, contact: content.contact, onFail: toast });
  };
  const next = () => {
    if (!check(step)) {
      requestAnimationFrame(() => qm.current?.querySelector(".qs.on .fld.bad")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    if (step < 4) {
      goStep(step + 1);
      return;
    }
    sendNow();
  };

  /* ---------- open / close ---------- */
  const openQ = (pre?: string, sn?: number) => {
    if (!qm.current?.classList.contains("on")) sound("open");
    later(rcFit, 60);
    later(rcFit, 700);
    // Saved teaser options → answers (and the info panels of checked extras).
    st.set((x) => ({ ...x, form: applySaved(x.form, x.saved, c) }));
    const fm = st.get().form;
    setInfoOpen(Object.fromEntries(c.extras.map((x) => [x.key, fm.extras.includes(x.key)])));
    setOpen(true);
    setEverOpen(true);
    later(() => tear(rcEl.current), 50);
    lenis()?.stop();
    setMenu(false);
    goStep(sn || step);
    wvPaint();
    const p = pre && c.presets[pre as PresetKey];
    if (p) {
      const { field, option } = p;
      if (field === "extras" || field === "rush") {
        if ((c[field] as { key: string }[]).some((x) => x.key === option)) {
          toggleList(field, option, true);
          if (field === "extras") xOpen(option, true);
          later(() => toast(T.added + p.name), 700);
        }
      } else if ((c[field] as { key: string }[]).some((x) => x.key === option)) {
        set(field, option);
        if (field === "lic" || field === "credit") wvPaint();
        later(() => toast(T.added + p.name), 700);
      }
    }
  };
  const closeQ = () => {
    if (qm.current?.classList.contains("on")) sound("close");
    setOpen(false);
    lenis()?.start();
  };
  useCorpAction("openQuote", openQ);
  useCorpAction("closeQuote", closeQ);

  // Escape closes (the lightbox, when open, takes the key first).
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !open) return;
      if (rootEl()?.querySelector("#lb.on")) return;
      closeQ();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  });

  /* ---------- reset ---------- */
  useEffect(() => {
    if (!arm) return;
    const t = setTimeout(() => setArm(false), 3200);
    return () => clearTimeout(t);
  }, [arm]);
  const reset = () => {
    const fresh = initialState(c);
    st.set(() => fresh);
    setChoice(st, "type", "");
    setInfoOpen({});
    setBad({});
    setDateErr(DATE_EMPTY);
    setResetN((n) => n + 1);
    setOrder(null);
    goStep(1);
    wvPaint(true);
    toast(T.cleared);
    sound("settle");
  };

  /* ---------- sent: order labels ---------- */
  useEffect(() => {
    if (!s.sent) return;
    const RM = prefersReducedMotion();
    const T1 = RM ? 0 : 1;
    const ord: Order = { no: orderNo(), date: orderDate(), o: toAnswers(st.get(), c) };
    let D0 = 0;
    const rw = rwrap.current;
    const sl = slot.current;
    const desktop = !isMob() && !!rw && !!sl;
    const ts: ReturnType<typeof setTimeout>[] = [];
    const ivs: ReturnType<typeof setInterval>[] = [];
    let tearing = false;
    if (desktop) {
      const q = qd.current;
      if (q && q.scrollTop > 0) q.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
      if (rwrap.current?.querySelector(":scope > .ctl")?.firstChild) {
        tearing = true;
        D0 = RM ? 0 : 950;
        ts.push(setTimeout(() => sound("gulp"), 250 * T1));
      }
    }
    setOrder({ order: ord, phase: 0, inRwrap: desktop, top: desktop ? sl!.offsetTop + sl!.offsetHeight - 9 : undefined, tearing });
    const at = (fn: () => void, t: number) => ts.push(setTimeout(fn, D0 + t));
    const phase = (p: number) => setOrder((x) => (x ? { ...x, phase: p } : x));
    at(
      () =>
        requestAnimationFrame(() => {
          phase(1);
          if (T1) {
            let n = 0;
            const iv = setInterval(() => {
              sound("tick", n / 14);
              if (++n > 14) clearInterval(iv);
            }, 75);
            ivs.push(iv);
          }
        }),
      0,
    );
    at(() => (phase(2), sound("settle")), 1300 * T1);
    at(() => (phase(3), sound("lock")), 2050 * T1);
    at(() => (phase(4), sound("gulp")), 2900 * T1);
    at(() => phase(5), 3700 * T1);
    return () => {
      ts.forEach(clearTimeout);
      ivs.forEach(clearInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per send
  }, [s.sent]);

  // The request ticket (owned by sections/Contact) tears off while the order labels print.
  useEffect(() => {
    rwrap.current?.querySelector(":scope > .ctl")?.classList.toggle("tear", !!order?.tearing);
  }, [order?.tearing]);

  /* ---------- layout plumbing ---------- */
  // --qtoph and the sticky step nav under the top bar.
  useEffect(() => {
    const m = qm.current!;
    const t = qtop.current!;
    const sn = qsn.current!;
    const top = () => {
      const h = t.offsetHeight;
      sn.style.top = h + "px";
      return h;
    };
    const fit = () => m.style.setProperty("--qtoph", t.offsetHeight + "px");
    const ro = new ResizeObserver(fit);
    ro.observe(t);
    fit();
    const onScroll = () => {
      const h = top();
      const r = m.getBoundingClientRect();
      sn.classList.toggle("stuck", sn.getBoundingClientRect().top <= r.top + h + 1);
    };
    m.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", top);
    return () => {
      ro.disconnect();
      m.removeEventListener("scroll", onScroll);
      removeEventListener("resize", top);
    };
  }, []);
  useEffect(() => {
    if (!everOpen) return;
    const t = setTimeout(() => {
      if (qsn.current) qsn.current.style.top = (qtop.current?.offsetHeight ?? 0) + "px";
    }, 60);
    return () => clearTimeout(t);
  }, [open, everOpen]);
  // Sent: step nav hidden.
  useEffect(() => {
    if (qsn.current) qsn.current.style.visibility = s.sent ? "hidden" : "";
  }, [s.sent]);
  // Mobile: keep the active step visible in the scrolling step nav.
  useEffect(() => {
    const sn = qsn.current;
    const on = sn?.querySelector<HTMLElement>(".on");
    if (sn && on && sn.scrollWidth > sn.clientWidth + 4) sn.scrollTo({ left: Math.max(0, on.offsetLeft - sn.clientWidth / 2 + on.offsetWidth / 2), behavior: "smooth" });
  }, [step]);

  // "Good to know" pulses once when it scrolls into view.
  useEffect(() => {
    const el = kn.current;
    if (!el) return;
    const ts: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          ts.push(
            setTimeout(() => {
              el.classList.add("pulse");
              ts.push(setTimeout(() => el.classList.remove("pulse"), 1900));
            }, 450),
          );
        }),
      { threshold: 0.9 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      ts.forEach(clearTimeout);
    };
  }, []);

  // Mobile: the ticket is a bottom sheet — tap or drag its handle.
  useEffect(() => {
    const q = qd.current!;
    const h = qdh.current!;
    type Drag = { y0: number; b: number; c: number; open: boolean; moved: boolean; y: number; hist: [number, number][] };
    let drag: Drag | null = null;
    let noClick = 0;
    const ts: ReturnType<typeof setTimeout>[] = [];
    const setY = (y: number) => (q.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`);
    const toggle = (on?: boolean) => {
      q.classList.toggle("op", on);
      ts.push(setTimeout(() => tear(rcEl.current), 80));
    };
    const down = (e: PointerEvent) => {
      if (!isMob() || e.pointerType === "mouse" || qm.current?.classList.contains("sent")) return;
      const cl = Math.max(0, q.offsetHeight - h.offsetHeight);
      const op = q.classList.contains("op");
      drag = { y0: e.clientY, b: op ? 0 : cl, c: cl, open: op, moved: false, y: op ? 0 : cl, hist: [[performance.now(), e.clientY]] };
      h.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dy = e.clientY - drag.y0;
      if (!drag.moved && Math.abs(dy) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        q.style.transition = "none";
        q.classList.add("drg");
      }
      const y = Math.max(0, Math.min(drag.c, drag.b + dy));
      setY(y);
      drag.y = y;
      drag.hist.push([performance.now(), e.clientY]);
      if (drag.hist.length > 6) drag.hist.shift();
    };
    const end = () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.moved) return;
      noClick = performance.now();
      const a = d.hist[0];
      const z = d.hist[d.hist.length - 1];
      const v = (z[1] - a[1]) / Math.max(16, z[0] - a[0]);
      const op = v < -0.45 ? true : v > 0.45 ? false : d.open ? d.y < d.c / 3 : d.y < (d.c * 2) / 3;
      const left = op ? d.y : d.c - d.y;
      const ms = Math.round(Math.max(220, Math.min(520, (left / Math.max(0.8, Math.abs(v))) * 1.2)));
      q.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1)`;
      setY(op ? 0 : d.c);
      q.classList.remove("drg");
      if (op !== q.classList.contains("op")) toggle(op);
      ts.push(
        setTimeout(() => {
          q.style.transition = "";
          q.style.transform = "";
        }, ms + 30),
      );
    };
    const click = (e: MouseEvent) => {
      if (performance.now() - noClick < 450) {
        e.preventDefault();
        return;
      }
      toggle();
    };
    h.addEventListener("pointerdown", down);
    h.addEventListener("pointermove", move);
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
    h.addEventListener("click", click);
    return () => {
      h.removeEventListener("pointerdown", down);
      h.removeEventListener("pointermove", move);
      h.removeEventListener("pointerup", end);
      h.removeEventListener("pointercancel", end);
      h.removeEventListener("click", click);
      ts.forEach(clearTimeout);
    };
  }, []);

  /* ---------- sliders (step 1 hours, step 4 licence + credit) ---------- */
  const H = c.hours;
  const ucf = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const licI = licIndex(c, f.lic);
  const tier = tierOf(c, f.lic);
  const tierLic = c.lic.find((l) => l.key === c.licSlider[tier])!;
  const wvOn = f.credit === c.credit[1].key;
  const licTicks = () => c.licSlider.map((k) => c.lic.find((l) => l.key === k)!).map((l) => (innerWidth < 560 ? l.tickShort : l.tick));
  const s4pad = (cx: CanvasRenderingContext2D, C: SlColors) => {
    cx.save();
    cx.font = `650 12.5px ${C.fm}`;
    const t = licTicks();
    const w = Math.max(cx.measureText(t[0]).width, cx.measureText(t[3]).width);
    cx.restore();
    return Math.ceil(w / 2 + 4);
  };
  const s4z = useRef<HTMLDivElement>(null);
  useEffect(() => s4z.current?.style.setProperty("--pad", "14px"), []);

  /* ---------- choice groups ---------- */
  const lbSmall = (a: string, b: string) => (
    <>
      {a}
      <small>{b}</small>
    </>
  );
  const rushOpts: PopOption[] = c.rush.map((r) => ({
    key: r.key,
    value: r.value,
    o: <Opt label={r.label} small={r.small} tag={["04", "+€" + c.pricing.rushPerDay + "/day"]} />,
    body: { ti: r.label, ds: r.small, tg: "+€" + c.pricing.rushPerDay + "/day" },
  }));
  const speedOpts: PopOption[] = c.speed.map((sp) => ({
    key: sp.key,
    value: sp.value,
    id: sp.oneDay ? "nd" : undefined,
    disabled: sp.oneDay ? f.days > 1 : undefined,
    o: <Opt label={sp.label} small={sp.small} tag={["04", sp.tag]} />,
    body: { ti: sp.label, ds: sp.small, tg: sp.tag },
  }));
  const licOpts: PopOption[] = c.lic.map((l) => ({
    key: l.key,
    value: l.value,
    o: (
      <>
        <b>{l.title}</b>
        <span className="ds">{l.ds}</span>
        <span className="ft mono">
          {l.ft}
          {l.pt && <span className="pt">{l.pt}</span>}
        </span>
        <i className="pt2 mono">
          <span>→ 07</span>
        </i>
      </>
    ),
    body: { ti: l.title, ds: l.ds, ft: l.ft + (l.pt ?? "") },
  }));
  const creditOpts: PopOption[] = c.credit.map((cr) => ({
    key: cr.key,
    value: cr.value,
    o: (
      <>
        <b>{cr.title}</b>
        <span className="ft mono">
          {cr.ft}
          <span className="pt">{cr.pt}</span>
        </span>
        <i className="pt2 mono">
          <span>→ 07</span>
        </i>
      </>
    ),
    body: { ti: cr.title, ft: cr.ft + cr.pt },
  }));

  const extrasGroup = (group: "deliverables" | "scope") => (
    <div className="ch c1" data-k="extras">
      {" "}
      {c.extras
        .filter((x) => x.group === group)
        .map((x) => {
          const inf = c.info[x.info];
          const op = !!infoOpen[x.key];
          return (
            <Fragment key={x.key}>
              <div className={"xw" + (op ? " op" : "")}>
                <label>
                  <input
                    type="checkbox"
                    name="extras"
                    value={x.value}
                    checked={f.extras.includes(x.key)}
                    onChange={(e) => {
                      toggleList("extras", x.key, e.target.checked);
                      xOpen(x.key, e.target.checked);
                    }}
                  />
                  <span className="o">
                    <Opt label={x.label} small={x.small} tag={["06", "on quote"]} />
                  </span>
                </label>
                <button type="button" className="info" data-info={x.info} aria-label={x.infoAria} onClick={() => xOpen(x.key, !op)}>
                  i
                </button>
              </div>
              <div className={"xd" + (op ? " op" : "")} data-xd={x.info}>
                <div>
                  <div className="xdi">
                    {inf?.img ? (
                      <figure>
                        <img src={corp.img.src(inf.img) || undefined} alt="" />
                      </figure>
                    ) : (
                      <figure className="nf">{T.exampleTodo}</figure>
                    )}
                    <div>
                      <b>{inf?.t}</b>
                      <p>{inf?.d}</p>
                      <span className="mono">{T.example}</span>
                    </div>
                  </div>
                </div>
              </div>{" "}
            </Fragment>
          );
        })}
    </div>
  );

  const fld = (k: keyof Bad | null, children: ReactNode, extra = "") => <div className={"fld" + extra + (k && bad[k] ? " bad" : "")}>{children}</div>;
  const stepCls = (n: number) => "qs" + (!s.sent && step === n ? " on" : "");
  const firstName = f.pname.trim().split(" ")[0] || T.done.there;

  return (
    <div ref={qm} id="qm" data-lenis-prevent="" aria-hidden={open ? "false" : "true"} data-s4="slide" data-tk="label" className={open ? "on" + (s.sent ? " sent" : "") : s.sent ? "sent" : undefined}>
      {" "}
      <div className="qf" ref={qfRef}>
        {" "}
        <div className="qtop" ref={qtop}>
          <span className="wm">
            <span className="H">{T.wm}</span> <span className="mono">{T.wmSub}</span>
          </span>
          <button
            type="button"
            className={"qso mono" + (arm ? " arm" : "")}
            data-c="Reset"
            onClick={() => {
              if (!arm) setArm(true);
              else {
                setArm(false);
                reset();
              }
            }}
          >
            <span aria-hidden="true">↺</span> <b>{arm ? T.armed : T.startOver}</b>
          </button>
          <button id="qx" onClick={closeQ}>
            {T.close}
          </button>
        </div>{" "}
        <div className="qsn mono qsn16" id="qsn" ref={qsn}>
          {T.steps.map((t, k) => (
            <span
              key={k}
              className={k === step - 1 ? "on" : k < step - 1 ? "dn" : undefined}
              data-c={"Step " + (k + 1)}
              onClick={() => {
                if (k + 1 < step || check(step)) goStep(k + 1);
              }}
            >
              {t}
            </span>
          ))}
        </div>{" "}
        <form className="qsteps" id="qform" noValidate autoComplete="on" onMouseOver={onFormOver} onMouseLeave={() => setHl(null)} onFocus={onFormFocus} onSubmit={(e) => e.preventDefault()}>
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", opacity: "0" }}
            name="_hp"
            value={f.hp}
            onChange={(e) => set("hp", e.target.value)}
          />{" "}
          {/* ---------- 1 · you & the event ---------- */}
          <div className={stepCls(1)} data-s="1">
            {" "}
            <h3>
              {T.s1.h[0]}
              <em>{T.s1.h[1]}</em>
            </h3>{" "}
            <p>{T.s1.p}</p>{" "}
            <div className="qgrp mono">
              <b>01</b>
              {T.grp.general}
            </div>{" "}
            <div className="two gd">
              {" "}
              {fld(
                "pname",
                <>
                  <label className="lb" htmlFor="q-pn">
                    {T.f.pname[0]}
                  </label>
                  <input className="inp" id="q-pn" autoComplete="name" {...text("pname", "pname")} />
                  <div className="err">{T.f.pname[1]}</div>
                </>,
              )}{" "}
              {fld(
                null,
                <>
                  <label className="lb" htmlFor="q-ro">
                    {lbSmall(T.f.role[0], T.optional)}
                  </label>
                  <input className="inp" id="q-ro" autoComplete="organization-title" placeholder={T.f.role[1]} {...text("role")} />
                </>,
              )}{" "}
              {fld(
                "company",
                <>
                  <label className="lb" htmlFor="q-co">
                    {T.f.company[0]}
                  </label>
                  <input className="inp" id="q-co" autoComplete="organization" {...text("company", "company")} />
                  <div className="err">{T.f.company[1]}</div>
                </>,
              )}{" "}
              {fld(
                "email",
                <>
                  <label className="lb" htmlFor="q-em">
                    {T.f.email[0]}
                  </label>
                  <input className="inp" type="email" id="q-em" autoComplete="email" {...text("email", "email")} />
                  <div className="err">{T.f.email[1]}</div>
                </>,
              )}{" "}
              {fld(
                null,
                <>
                  <label className="lb" htmlFor="q-ph">
                    {lbSmall(T.f.phone, T.optional)}
                  </label>
                  <input className="inp" type="tel" id="q-ph" autoComplete="tel" {...text("phone")} />
                </>,
              )}{" "}
              {fld(
                null,
                <>
                  <label className="lb" htmlFor="q-name">
                    {lbSmall(T.f.event[0], T.optional)}
                  </label>
                  <input className="inp" id="q-name" placeholder={T.f.event[1]} {...text("event")} />
                </>,
              )}{" "}
              {fld(
                "date",
                <>
                  <label className="lb" htmlFor="q-date">
                    {lbSmall(T.f.date[0], T.f.date[1])}
                  </label>
                  <input
                    className="inp"
                    id="q-date"
                    placeholder={T.f.date[2]}
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="off"
                    name="date"
                    value={f.date}
                    onChange={(e) => {
                      const v = formatDateInput(e.target.value);
                      set("date", v);
                      dateShow(false, v);
                    }}
                    onBlur={() => {
                      if (f.date) dateShow(true);
                    }}
                  />
                  <div className="err" id="q-date-err">
                    {dateErr}
                  </div>
                </>,
              )}{" "}
              {fld(
                "loc",
                <>
                  <label className="lb" htmlFor="q-loc">
                    {T.f.loc[0]}
                  </label>
                  <input className="inp" id="q-loc" placeholder={T.f.loc[1]} {...text("loc", "loc")} />
                  <div className="err">{T.f.loc[2]}</div>
                </>,
              )}{" "}
            </div>{" "}
            <div className="fld gdx">
              <div className="ch c2">
                <label>
                  <input type="checkbox" name="agency" value="Yes" checked={f.agency} onChange={(e) => set("agency", e.target.checked)} />
                  <span className="o">{T.f.agency}</span>
                </label>
                <label>
                  <input type="checkbox" name="abroad" value="yes" checked={f.abroad} onChange={(e) => set("abroad", e.target.checked)} />
                  <span className="o">
                    <Opt label={T.f.abroad[0]} small={T.f.abroad[1]} tag={["03", "+ travel & prep"]} />
                  </span>
                </label>
              </div>
            </div>{" "}
            <div className="qgrp mono">
              <b>02</b>
              {T.grp.budget}
            </div>{" "}
            <div className="fld">
              <div className="lb">{lbSmall(T.f.budget[0], T.f.budget[1])}</div>
              <input type="hidden" id="q-bud" name="budget" value={o.budget} />
              <QuoteRange st={st} id="sl-bud" range="bud" />
            </div>{" "}
            <div className="qgrp mono">
              <b>03</b>
              {T.grp.event}
            </div>{" "}
            {fld(
              "type",
              <>
                <div className="lb">{T.f.type[0]}</div>
                <div className="ch c3" data-k="type">
                  {" "}
                  {c.eventTypes.map((t) => (
                    <Fragment key={t.key}>
                      <label>
                        <input
                          type="radio"
                          name="type"
                          value={t.value}
                          checked={f.type === t.key}
                          onChange={() => {
                            set("type", t.key);
                            clearBad("type");
                          }}
                        />
                        <span className="o">{t.value}</span>
                      </label>{" "}
                    </Fragment>
                  ))}
                </div>
                <div className="err">{T.f.type[1]}</div>
              </>,
            )}{" "}
            <div className="dcv">
              {" "}
              <div className="fld">
                <div className="lb">{T.f.days[0]}</div>
                <div className="stp">
                  <button type="button" data-d="-1" aria-label={T.f.days[1]} onClick={() => setDays(f.days - 1)}>
                    −
                  </button>
                  <output id="q-days">{f.days}</output>
                  <button type="button" data-d="1" aria-label={T.f.days[2]} onClick={() => setDays(f.days + 1)}>
                    +
                  </button>
                </div>
              </div>{" "}
              <div className="fld">
                <div className="lb">{T.f.hours[0]}</div>
                <input type="hidden" name="hours" value="custom" />
                <input type="hidden" id="q-hrs" name="chrs" value={String(f.hours)} />
                <CanvasSlider
                  id="sl-hrs"
                  n={H.max - H.min + 1}
                  value={f.hours - H.min}
                  aria={T.f.hours[1]}
                  ends={H.ends}
                  tick={(i) => (H.ticks.includes(i + H.min) ? i + H.min + "H" : "")}
                  lab={(i) => {
                    const h = i + H.min;
                    return { v: ucf(H.words[h] ?? String(h)) + " hours", k: h + " H · " + (H.phrases.find((p) => h <= p.max)?.t ?? "").toUpperCase() };
                  }}
                  onSet={(i) => set("hours", i + H.min)}
                />
              </div>{" "}
            </div>{" "}
            <div className="fld">
              <div className="lb">{lbSmall(T.f.guests, T.optional)}</div>
              <input type="hidden" id="q-guests" name="guests" value={o.guests} />
              <QuoteRange st={st} id="sl-gst" range="gst" />
            </div>{" "}
          </div>{" "}
          {/* ---------- 2 · scope ---------- */}
          <div className={stepCls(2)} data-s="2">
            {" "}
            <h3>
              {T.s2.h[0]}
              <em>{T.s2.h[1]}</em>
            </h3>{" "}
            <p>{T.s2.p}</p>{" "}
            <div className="fld">
              <div className="lb">{T.f.medium}</div>
              <div className="ch c3" data-k="medium">
                {" "}
                {c.medium.map((m) => (
                  <Fragment key={m.key}>
                    <label>
                      <input type="radio" name="medium" value={m.value} checked={f.medium === m.key} onChange={() => set("medium", m.key)} />
                      <span className="o">
                        <Opt label={m.label} tag={[m.photo && !m.video ? "04" : "05", m.tag]} />
                      </span>
                    </label>{" "}
                  </Fragment>
                ))}
              </div>
            </div>{" "}
            <div className="fld">
              <div className="lb">{lbSmall(T.f.extras[0], T.f.extras[1])}</div> {extrasGroup("deliverables")}{" "}
            </div>{" "}
            <div className="fld">
              <div className="lb">{lbSmall(T.f.scope[0], T.f.scope[1])}</div> {extrasGroup("scope")}{" "}
            </div>{" "}
          </div>{" "}
          {/* ---------- 3 · turnaround ---------- */}
          <div className={stepCls(3)} data-s="3">
            {" "}
            <h3>
              {T.s3.h[0]}
              <em>{T.s3.h[1]}</em>
            </h3>{" "}
            <p>{T.s3.p}</p>{" "}
            <div className="fld">
              <div className="lb">{lbSmall(T.f.rush[0], T.f.rush[1])}</div>
              <ChoicePop
                key={"rush" + resetN}
                k="rush"
                cls="ch c1 pc"
                type="checkbox"
                name="rush"
                opts={rushOpts}
                note={T.f.rush[1]}
                checked={(k) => f.rush.includes(k)}
                onChange={(k, on) => toggleList("rush", k, on)}
              />
            </div>{" "}
            <div className="fld">
              <div className="lb">{T.f.speed}</div>
              <ChoicePop key={"speed" + resetN} k="speed" cls="ch c1 pc" type="radio" name="speed" opts={speedOpts} checked={(k) => f.speed === k} onChange={(k) => set("speed", k)} />
            </div>{" "}
          </div>{" "}
          {/* ---------- 4 · usage & notes ---------- */}
          <div className={stepCls(4)} data-s="4">
            {" "}
            <h3>
              {T.s4.h[0]}
              <em>{T.s4.h[1]}</em>
            </h3>{" "}
            <p>{T.s4.p}</p>{" "}
            <div className="fld s4s">
              <div className="lb">{lbSmall(T.f.useSlide[0], T.f.useSlide[1])}</div>
              <CanvasSlider
                id="sl-lic"
                className="s4l"
                n={4}
                value={licI}
                aria="Licence"
                pad={s4pad}
                tick={(i) => licTicks()[i]}
                lab={(i) => {
                  const l = c.lic.find((x) => x.key === c.licSlider[i])!;
                  return { v: l.slider, k: l.sliderNote };
                }}
                onSet={(i, final) => {
                  const l = c.lic.find((x) => x.key === c.licSlider[i])!;
                  if (st.get().form.lic !== l.key) set("lic", l.key);
                  setS4li((x) => (final ? { info: l.info, from: x.info.p, seq: x.seq + 1, dim: false } : { ...x, dim: true }));
                  wvPaint();
                }}
              />
              <S4Info id="s4li" {...s4li} />{" "}
              <div className="lb s4wl">{lbSmall(T.f.creditSlide[0], T.f.creditSlide[1])}</div>
              <CanvasSlider
                id="sl-wv"
                className="s4w"
                n={4}
                value={wvOn ? tier : 0}
                aria="Photo credit"
                pad={s4pad}
                glide
                tick={(i) => T.wvTicks[i]}
                fix={(k) => (k === 0 ? 0 : tier)}
                dim={(i) => i > 0 && i !== tier}
                lab={(i) => (i === 0 ? T.withCredit : T.without(Math.round(tierLic.waiver * 100), tierLic.waiverName))}
                onSet={(i) => {
                  const key = i ? c.credit[1].key : c.credit[0].key;
                  if (st.get().form.credit !== key) set("credit", key);
                  wvPaint(true);
                }}
                onPad={(p) => s4z.current?.style.setProperty("--pad", p + "px")}
                before={
                  <div className="s4z mono" aria-hidden="true" ref={s4z}>
                    <span className="s4z1">
                      <i />
                      <b>{T.f.noCredit}</b>
                      <i />
                    </span>
                  </div>
                }
              />
              <p className="s4why">
                <span className="mono">{T.f.why[0]}</span>
                {T.f.why[1]}
              </p>
              <S4Info id="s4wi" info={wv.info} from={wv.from} seq={wv.seq} dim={!wvOn} wvp={!wvOn} hidden={!wvOn} />
            </div>
            <div className="fld">
              <div className="lb">{lbSmall(T.f.use[0], T.f.use[1])}</div>
              <ChoicePop
                key={"lic" + resetN}
                k="lic"
                cls="ch c1 lic pc"
                type="radio"
                name="lic"
                opts={licOpts}
                note={T.f.use[1]}
                checked={(k) => f.lic === k}
                onChange={(k) => {
                  set("lic", k);
                  wvPaint();
                }}
              />{" "}
              <div className="kn" ref={kn}>
                <div className="knh mono" role="button" tabIndex={0} data-c="Open" onClick={() => kn.current?.classList.toggle("op")}>
                  {T.kn}
                </div>{" "}
                {c.knowledge.map((q) => (
                  <Fragment key={q.q}>
                    <details>
                      <summary>{q.q}</summary>
                      <p>
                        {q.a}
                        {q.tbc && <span className="tbc mono">{q.tbc}</span>}
                      </p>
                    </details>{" "}
                  </Fragment>
                ))}
              </div>{" "}
            </div>{" "}
            <div className="fld">
              <div className="lb">{T.f.credit}</div> <p className="hint">{T.f.hint}</p>{" "}
              <ChoicePop
                key={"credit" + resetN}
                k="credit"
                cls="ch c1 pc"
                type="radio"
                name="credit"
                opts={creditOpts}
                checked={(k) => f.credit === k}
                onChange={(k) => {
                  set("credit", k);
                  wvPaint();
                }}
              />{" "}
              <div className="wt" id="wt" aria-label={T.wt.aria}>
                <div className="wth mono">{T.wt.h}</div>{" "}
                <div className="wtr">
                  {c.licSlider.slice(1).map((k) => {
                    const l = c.lic.find((x) => x.key === k)!;
                    const cls = [l.key === (f.lic === "unsure" ? "standard" : f.lic) ? "on" : "", wvOn ? "act" : ""].filter(Boolean).join(" ");
                    return (
                      <div key={k} data-l={l.value} className={cls || undefined}>
                        <span>{l.tick}</span>
                        <b>{"+" + Math.round(l.waiver * 100) + "%"}</b>
                      </div>
                    );
                  })}
                </div>{" "}
                <p>{T.wt.p}</p>
              </div>{" "}
            </div>{" "}
            <div className="qgrp mono">{T.grp.notes}</div>{" "}
            <div className="fld">
              <label className="lb" htmlFor="q-nt">
                {lbSmall(T.f.notes[0], T.optional)}
              </label>
              <textarea className="inp" id="q-nt" placeholder={T.f.notes[1]} {...text("notes")} />
            </div>{" "}
          </div>{" "}
          {/* ---------- sent ---------- */}
          <div className={"done" + (s.sent ? " on" : "") + (order ? " olon" : "")} id="qdone">
            {" "}
            <span className="mono mu">{T.done.k}</span>{" "}
            <h3>
              {T.done.h[0]}
              <em>{T.done.h[1]}</em>
              {T.done.h[2]}
              <span id="dn" hidden>
                {s.sent ? firstName : null}
              </span>
            </h3>{" "}
            <p className="lead">{T.done.lead}</p>{" "}
            <div className="olw" aria-live="polite">
              {order && (
                <>
                  <OrderIntro />
                  {!order.inRwrap && <OrderStage order={order.order} phase={order.phase} inRwrap={false} />}
                </>
              )}
            </div>
            <ol>
              {c.doneSteps.map((d, k) => (
                <li key={k}>
                  <span className="mono">{pad(k + 1)}</span>
                  {d}
                </li>
              ))}
            </ol>{" "}
          </div>{" "}
          <div className="qnav" id="qnav" style={s.sent ? { display: "none" } : undefined}>
            <button type="button" className="bk" id="qbk" hidden={step === 1} onClick={() => goStep(Math.max(1, step - 1))}>
              {T.back}
            </button>
            <button type="button" className="btn" id="qnx" onClick={next}>
              {step === 4 ? T.send : T.cont}
              <Arrow />
            </button>
          </div>{" "}
        </form>{" "}
      </div>{" "}
      <div className="qd" id="qd" ref={qd}>
        <button type="button" className="qdh mono" id="qdh" ref={qdh}>
          <span>{T.ticket}</span>
          <b id="qdhv">{qdhv}</b>
          <i aria-hidden="true">↑</i>
        </button>
        <div className="rwrap" ref={rwrap}>
          <div className="slot" ref={slot} />
          <div className="rsh" ref={rsh}>
            <Receipt est={est} answers={o} content={c} stamp={stamp} disp={content.contact.disp} hl={hl} onPaint={onPaint} />
          </div>
          <span className="mono rnote">{T.rnote}</span>
          <RequestTicket />
          {order?.inRwrap && <OrderStage order={order.order} phase={order.phase} inRwrap top={order.top} />}
        </div>
      </div>{" "}
    </div>
  );
}

/** Waiver card for a licence tier (the design's wInfo). */
function waiverInfo(c: QuoteContent, tier: number): Info {
  const l = c.lic.find((x) => x.key === c.licSlider[tier]) ?? c.lic[0];
  return { t: c.waiverInfo.t + l.waiverName, d: c.waiverInfo.d, p: Math.round(l.waiver * 100), n: c.waiverInfo.n };
}

