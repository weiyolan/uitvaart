"use client";
/* Quote teaser (#quote): event type, guests / budget ranges and the option
   cards (Coverage / Turnaround / Usage tabs) the visitor can save on this
   device. Everything picked here is carried into the quote builder (#qm).
   Shares its state with the builder through quote/store.ts. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCorp, useCorpScroll } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import { Arrow } from "../ui/Arrow";
import { ContactCells } from "../ui/ContactCells";
import { SwipeStart } from "../overlays/quote/SwipeStart";
import { QuoteRange } from "../overlays/quote/QuoteRange";
import { tear } from "../overlays/quote/tear";
import { scrambleText } from "../lib/text";
import { isMob, pad, prefersReducedMotion } from "../lib/util";
import type { PresetKey, TeaserGroup } from "../content/quote";
import { quoteStoreFor, savedKeys, setChoice, teaserProgress, togglePreset, useQuoteState, type QuoteStore } from "../quote/store";

const T = {
  label: "(05)",
  labelText: " Your quote, made to measure",
  lead: "These are the details I need to prepare an accurate quote, and the more you fill in, the more precise it will be. You can already pick your preferences below, and they carry over to the full quote builder when you open it.",
  eventKicker: "Your event",
  eventTitle: ["What kind of ", "event is it?"] as const,
  typeKicker: "[+] Type",
  scaleKicker: "Scale",
  scaleTitle: ["Guests and ", "budget"] as const,
  guests: "Expected guests",
  budget: "Budget you’d like to stay within",
  sh: {
    type: ["01", "Your event", "What kind of event is it?"],
    gst: ["02", "Guests", "Roughly how many?"],
    bud: ["03", "Budget", "Excl. VAT"],
  } as Record<string, [string, string, string]>,
  prefs: "Your preferences",
  ofSix: "of 6 answered",
  prefsText: "The more you fill in, the more accurate my quote will be. Everything you pick here is already filled in when you open the full builder.",
  prefRows: ["Event", "Guests", "Budget", "Coverage", "Turnaround", "Usage"],
  openFull: "Open the full quote builder",
  call: "Call",
  mail: "E-mail",
  tabsAria: "Quote categories",
  colIncluded: "Always included",
  colAdd: "Add what you need · it carries over to the builder",
  next: "Next · ",
  backTo: "Back to ",
  alwaysIncluded: "Always included",
  ready: "Ready when you are",
  fullBuilder: "Full quote builder",
  build: "Build your quote",
  nothingPicked: "Nothing picked yet",
  picked: (n: number) => `${n} of 6 picked · they carry over`,
  minutes: "About 2 minutes · nothing is binding",
  tray: {
    hd: "MILO WEILER",
    sub: "YOUR QUOTE · SAVED DRAFT",
    incl: "ALWAYS INCLUDED",
    inclRows: ["FULL PHOTO COVERAGE", "DELIVERY IN 1 WEEK", "STANDARD LICENCE"],
    inclVal: "INCL.",
    choices: "YOUR CHOICES",
    empty: ["CLICK AN OPTION ON THE LEFT", "TO SAVE IT HERE"],
    foot: ["EVENT DETAILS AND ESTIMATE", "FOLLOW IN THE QUOTE BUILDER"],
    cont: "Continue in the quote builder",
    open: "Open the quote builder",
    saved: "Saved on this device · ",
    clear: "Clear",
    nothing: "Nothing saved yet",
  },
};

const ICON_QUOTE = (
  <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M4 5h12M4 10h12M4 15h12" />
    <circle cx="7" cy="5" r="1.6" fill="currentColor" />
    <circle cx="13" cy="10" r="1.6" fill="currentColor" />
    <circle cx="9" cy="15" r="1.6" fill="currentColor" />
  </svg>
);
const ICON_CALL = (
  <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M4.5 3h3l1.5 4-2 1.3a9 9 0 0 0 4.7 4.7L13 11l4 1.5v3A1.5 1.5 0 0 1 15.5 17 13 13 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z" />
  </svg>
);
const ICON_MAIL = (
  <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
    <path d="m3 5.5 7 5.5 7-5.5" />
  </svg>
);

const SEP40 = "-".repeat(40);

/** The quote store of this page. */
export function useQuoteStore(): QuoteStore {
  const { quote, content } = useCorp();
  return quoteStoreFor(quote, content.quote);
}

export function QuoteTeaser() {
  const corp = useCorp();
  const { content, act, sound, quote: bridge, resize } = corp;
  const c = content.quote;
  const st = useQuoteStore();
  const s = useQuoteState(st);
  const sec = useRef<HTMLElement>(null);
  const trayRef = useRef<HTMLElement>(null);
  const q14r = useRef<HTMLDivElement>(null);
  const q16c = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(1);
  const [trayOn, setTrayOn] = useState(false);
  const [cellGroup, setCellGroup] = useState<HTMLElement | null>(null);
  const keys = savedKeys(s.saved, c);
  const prog = teaserProgress(s, c);
  const groups = c.teaser.groups;

  // Saved presets + remembered event type from this device.
  useEffect(() => st.load(), [st]);

  // Bridge: saved count + tray visibility (the mobile bar hides behind the tray).
  useEffect(() => bridge.set({ saved: keys.length, trayOn }), [bridge, keys.length, trayOn]);

  // Section .sent while the builder shows its sent state (imperative: other code toggles classes on sections).
  useEffect(() => {
    sec.current?.classList.toggle("sent", s.sent);
  }, [s.sent]);

  // Mobile: the saved tray shows while the section fills the viewport.
  useCorpScroll(() => {
    const el = sec.current;
    if (!el || !isMob()) return;
    const r = el.getBoundingClientRect();
    const on = savedKeys(st.get().saved, c).length > 0 && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.6;
    setTrayOn((o) => (o === on ? o : on));
  }, [st, c]);

  // Torn edges of the saved draft (every repaint).
  useEffect(() => {
    const id = requestAnimationFrame(() => tear(trayRef.current?.querySelector<HTMLElement>(".mt6") ?? null));
    return () => cancelAnimationFrame(id);
  }, [keys.length, s.saved]);

  // Tabs: replay the row animation, re-measure the page.
  const tabTo = (n: number) => {
    n = ((n - 1 + 3) % 3) + 1;
    setTab(n);
    sec.current?.querySelectorAll(".q6r").forEach((r, k) => {
      if (k === n - 1) {
        r.classList.remove("q8in");
        void (r as HTMLElement).offsetWidth;
        r.classList.add("q8in");
      }
    });
    setTimeout(resize, 80);
  };

  // Event type chips (cards + compact chips): pick / unpick.
  const pickType = (key: string) => {
    const cur = st.get().form.type;
    if (cur !== key) {
      setChoice(st, "type", key);
      sound("lock");
    } else {
      setChoice(st, "type", "");
      sound("close");
    }
  };

  // Option cards / chips: save / unsave.
  const savePreset = (k: PresetKey, b: HTMLElement) => {
    if (togglePreset(st, k)) scrambleText(b.querySelector("b"), 2);
  };

  // Cards: .sel / aria / cursor label — imperative, the cards also carry reveal classes.
  useLayoutEffect(() => {
    const root = sec.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>(".bc[data-pre]").forEach((b) => {
      const on = !!s.saved[b.dataset.pre as PresetKey];
      b.classList.toggle("sel", on);
      b.setAttribute("aria-pressed", String(on));
      b.dataset.c = on ? "Remove" : "Save";
    });
    root.querySelectorAll<HTMLElement>(".bc[data-ty]").forEach((b) => {
      const on = b.dataset.ty === s.form.type;
      b.classList.toggle("sel", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }, [s.saved, s.form.type]);

  // Answered count: scramble when it changes.
  const kRef = useRef<HTMLElement>(null);
  const lastN = useRef(prog.n);
  useEffect(() => {
    if (lastN.current !== prog.n) {
      lastN.current = prog.n;
      scrambleText(kRef.current, 2);
    }
  }, [prog.n]);

  // Wide layout: the right column starts level with the type cards (--q05t).
  useEffect(() => {
    const wide = matchMedia("(min-width:1181px)");
    let tm: ReturnType<typeof setTimeout> | undefined;
    const fit = () => {
      const qr = q14r.current;
      const c1 = sec.current?.querySelector(".q13tys");
      if (!qr) return;
      if (!wide.matches) {
        qr.style.removeProperty("--q05t");
        return;
      }
      if (!c1) return;
      const b = qr.getBoundingClientRect();
      const mt = parseFloat(getComputedStyle(qr).marginTop) || 0;
      const top0 = b.top - mt;
      const ct = c1.getBoundingClientRect().top;
      if (Math.abs(b.top - ct) > 0) qr.style.setProperty("--q05t", Math.max(0, Math.round(ct - top0)) + "px");
    };
    const go = () => {
      clearTimeout(tm);
      tm = setTimeout(fit, 120);
    };
    addEventListener("resize", go);
    document.fonts?.ready.then(go);
    go();
    const t2 = setTimeout(go, 900);
    return () => {
      removeEventListener("resize", go);
      clearTimeout(tm);
      clearTimeout(t2);
    };
  }, []);

  // Mobile: cards in horizontal rows flip in as they scroll into view; rows nudge once; .end at the end.
  useEffect(() => {
    const root = sec.current;
    if (!root || !isMob()) return;
    const obs: IntersectionObserver[] = [];
    const rows = [...root.querySelectorAll<HTMLElement>(".q13tys,.q6c")];
    rows.forEach((g) => {
      const isTypes = g.classList.contains("q13tys");
      const o = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            const el = e.target as HTMLElement;
            const r = e.intersectionRatio;
            const rb = e.rootBounds;
            if (rb) el.dataset.fs = e.boundingClientRect.left < rb.left + rb.width / 2 ? "l" : "r";
            if (r >= 0.18) el.classList.add("qin");
            else if (isTypes ? r < 0.06 : r <= 0.18) el.classList.remove("qin");
          }),
        { root: g, threshold: [0, 0.06, 0.1, 0.18, 0.2, 0.3, 0.36, 0.42, 0.5, 0.6, 0.7, 1] },
      );
      g.querySelectorAll<HTMLElement>(".bc").forEach((b) => {
        b.classList.add("qm");
        o.observe(b);
      });
      obs.push(o);
    });
    const onRowScroll = (e: Event) => {
      const g = e.currentTarget as HTMLElement;
      g.classList.toggle("end", g.scrollLeft + g.clientWidth >= g.scrollWidth - 6);
    };
    rows.forEach((g) => g.addEventListener("scroll", onRowScroll, { passive: true }));
    const timers: ReturnType<typeof setTimeout>[] = [];
    const nud = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting || prefersReducedMotion()) return;
          const g = e.target as HTMLElement;
          nud.unobserve(g);
          if (g.scrollLeft > 2) return;
          timers.push(
            setTimeout(() => {
              g.scrollTo({ left: 56, behavior: "smooth" });
              timers.push(setTimeout(() => g.scrollTo({ left: 0, behavior: "smooth" }), 620));
            }, 250),
          );
        }),
      { threshold: 0.8 },
    );
    rows.forEach((g) => nud.observe(g));
    return () => {
      obs.forEach((o) => o.disconnect());
      nud.disconnect();
      rows.forEach((g) => g.removeEventListener("scroll", onRowScroll));
      timers.forEach(clearTimeout);
    };
  }, []);

  // The contact-cell group gets the mobile swipe button as its first child (.g18).
  useLayoutEffect(() => {
    const g = q16c.current?.querySelector<HTMLElement>(".gcg");
    if (!g) return;
    g.classList.add("g18");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- portal target exists only after ContactCells rendered
    setCellGroup(g);
    return () => g.classList.remove("g18");
  }, []);
  const swipeHost = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const g = cellGroup;
    const b = g?.querySelector<HTMLElement>(":scope > .sw18");
    if (g && b && g.firstChild !== b) g.insertBefore(b, g.firstChild);
  }, [cellGroup]);

  const prefValue = (k: string) => {
    const pick = (gk: string) =>
      (prog.groups[gk] ?? [])
        .filter((p) => s.saved[p])
        .map((p) => c.presets[p].name)
        .join(", ");
    const r = s.ranges;
    switch (k) {
      case "type":
        return prog.has.type ? (c.eventTypes.find((t) => t.key === s.form.type)?.value ?? "") : "";
      case "gst":
        return prog.has.gst ? (r.gst.off ? c.guests.offLabel : `${c.guests.values[r.gst.a]}–${c.guests.values[r.gst.b]}${r.gst.b === c.guests.values.length - 1 ? "+" : ""}`) : "";
      case "bud": {
        const kk = (n: number) => (n >= 1000 ? "€" + (n / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 }) + "K" : "€" + n);
        const v = c.budget.values;
        return prog.has.bud ? (r.bud.off ? c.budget.offLabel : kk(v[r.bud.a]) + "–" + kk(v[r.bud.b]) + (r.bud.b === v.length - 1 ? "+" : "")) : "";
      }
      default:
        return pick(k);
    }
  };
  const prefRows: [string, string][] = ["type", "gst", "bud", "cov", "tur", "use"].map((k, i) => [T.prefRows[i], prefValue(k)]);

  const typeCards = c.eventTypes.map((t) => (
    <button key={t.key} type="button" className="bc opt q13ty" data-ty={t.key} data-c="Pick" aria-pressed="false" onClick={() => pickType(t.key)}>
      <span className="mono">{T.typeKicker}</span>
      <b>{t.value}</b>
      <i className="ck mono" aria-hidden="true" />
    </button>
  ));

  const shRow = (k: string, chips: React.ReactNode) => {
    const g = groups.find((x) => x.key === k);
    const h = T.sh[k] ?? [pad(3 + groups.indexOf(g!) + 1), g!.tab, g!.question];
    return (
      <div className={"qshr" + (prog.has[k] ? " done" : "")} data-k={k} key={k}>
        <div className="qshh">
          <span className="mono">{h[0]}</span>
          <b>{h[1]}</b>
          <small className="mono">{h[2]}</small>
        </div>
        <div className="qshc">{chips}</div>
      </div>
    );
  };
  const presetChips = (g: TeaserGroup) => (
    <>
      <span className="qchip inc">{g.included.chip}</span>
      {g.cards.map((cd) => {
        const on = !!s.saved[cd.pre];
        return (
          <button key={cd.pre} type="button" className={"qchip" + (on ? " sel" : "")} data-pre={cd.pre} aria-pressed={on} data-c={on ? "Remove" : "Save"} onClick={(e) => savePreset(cd.pre, e.currentTarget)}>
            {cd.chip}
          </button>
        );
      })}
    </>
  );

  return (
    <section ref={sec} id="quote" className="q6" data-v="A" data-t={tab}>
      {" "}
      <div className="wrap">
        <div className="q14">
          <div className="q14l">
            <div className="q13l">
              <div className="lbl mono">
                <b>{T.label}</b>
                {T.labelText}
              </div>
              <SplitHeading h={content.headings.quote} />
              <p className="txt">{T.lead}</p>
            </div>
          </div>
          <div className="q14m">
            <div className="q13ev">
              {" "}
              <div className="q13evi">
                {" "}
                <div className="q6h">
                  <span className="mono">{T.eventKicker}</span>
                  <h3>
                    {T.eventTitle[0]}
                    <em>{T.eventTitle[1]}</em>
                  </h3>
                </div>{" "}
                <div className="q13tys">{typeCards}</div> {" "}
              </div>{" "}
            </div>
            <div className="qsh">
              {" "}
              <div className="qshL">
                {" "}
                {shRow(
                  "type",
                  c.eventTypes.map((t) => {
                    const on = s.form.type === t.key;
                    return (
                      <button key={t.key} type="button" className={"qchip" + (on ? " sel" : "")} data-ty={t.key} aria-pressed={on} onClick={() => pickType(t.key)}>
                        {t.value}
                      </button>
                    );
                  }),
                )}{" "}
                {shRow("gst", <QuoteRange st={st} id="qshG" range="gst" mini />)} {shRow("bud", <QuoteRange st={st} id="qshB" range="bud" mini />)}{" "}
                {groups.map((g) => (
                  <span key={g.key} style={{ display: "contents" }}>
                    {shRow(g.key, presetChips(g))}{" "}
                  </span>
                ))}
              </div>{" "}
              <aside className="qshR">
                <span className="mono qshk">{T.prefs}</span>
                <div className="qshn">
                  <b className="q13k" ref={kRef}>
                    {prog.n}
                  </b>
                  <span>{T.ofSix}</span>
                </div>
                <div className="qshp" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <i key={k} className={k < prog.n ? "on" : undefined} />
                  ))}
                </div>{" "}
                <p>{T.prefsText}</p>{" "}
                <ul className="qshs mono" id="qshs">
                  {prefRows.map(([k, v]) => (
                    <li key={k} className={v ? "v" : ""}>
                      <span>{k}</span>
                      <b>{v || "–"}</b>
                    </li>
                  ))}
                </ul>
                <div className="cbr q13cta col">
                  <button type="button" className="cb f" data-quote="" data-c="Open">
                    {ICON_QUOTE}
                    <span>{T.openFull}</span>
                    <i aria-hidden="true">→</i>
                  </button>
                  <a className="cb" href={`tel:${content.contact.tel}`} data-c="Call">
                    {ICON_CALL}
                    <span>{T.call}</span>
                  </a>
                  <a className="cb" href={`mailto:${content.contact.mail}`} data-c="Write">
                    {ICON_MAIL}
                    <span>{T.mail}</span>
                  </a>
                </div>
              </aside>{" "}
            </div>
            <div className="q6g">
              {" "}
              <div className="q6m">
                {" "}
                <nav className="q8tab mono" aria-label={T.tabsAria}>
                  {groups.map((g, k) => {
                    const n = g.cards.filter((cd) => s.saved[cd.pre]).length;
                    return (
                      <button key={g.key} type="button" data-t={k + 1} className={tab === k + 1 ? "on" : undefined} onClick={() => tabTo(k + 1)}>
                        <i>{pad(k + 1)}</i>
                        {g.tab}
                        <s>{n ? `+${n}` : ""}</s>
                      </button>
                    );
                  })}
                </nav>
                <div className="q6col mono">
                  <span />
                  <span>{T.colIncluded}</span>
                  <span>{T.colAdd}</span>
                </div>
                <i className="q6band" aria-hidden="true" />{" "}
                {groups.map((g) => (
                  <span key={g.key} style={{ display: "contents" }}>
                    <div className="q6r">
                      <div className="q6h">
                        <span className="mono">{g.kicker}</span>
                        <h3>
                          {g.title[0]}
                          <em>{g.title[1]}</em>
                        </h3>
                      </div>
                      <div className="q6c">
                        <div className="bc inc r" style={{ transitionDelay: "0s" }}>
                          <span className="mono">{g.included.kicker}</span>
                          <b>{g.included.title}</b>
                          <p>{g.included.text}</p>
                        </div>
                        {g.cards.map((cd, k) => (
                          <button
                            key={cd.pre}
                            type="button"
                            className="bc opt r"
                            data-pre={cd.pre}
                            data-c="Save"
                            style={{ transitionDelay: `${(k + 1) * 0.05}s` }}
                            aria-pressed="false"
                            onClick={(e) => savePreset(cd.pre, e.currentTarget)}
                          >
                            <span className="mono">{cd.kicker}</span>
                            <b>{cd.title}</b>
                            <p>{cd.text}</p>
                            <i className="ck mono" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>{" "}
                  </span>
                ))}
                <div className="q8nx">
                  <span className="mono" id="q8c">
                    {`0${tab} / 03`}
                  </span>
                  <button type="button" className="q8n mono" id="q8n" onClick={() => tabTo(tab + 1)}>
                    {(tab < 3 ? T.next + groups[tab].tab : T.backTo + groups[0].tab) + " "}
                    <span>→</span>
                  </button>
                </div>{" "}
              </div>{" "}
              <aside ref={trayRef} className={"q6t" + (trayOn ? " on" : "")} id="q6t" aria-live="polite">
                <div className="rsh">
                  <div className="rcpt mt6">
                    <div className="c hd1">{T.tray.hd}</div>
                    <div className="c dim">{T.tray.sub}</div>
                    <div className="sep">{SEP40}</div>{" "}
                    <div className="grp">
                      <span className="gn">01</span>
                      <span>{T.tray.incl}</span>
                      <span />
                    </div>
                    {T.tray.inclRows.map((r) => (
                      <div key={r} className="row two b">
                        <span>{r}</span>
                        <span>{T.tray.inclVal}</span>
                      </div>
                    ))}{" "}
                    <div className="grp">
                      <span className="gn">02</span>
                      <span>{T.tray.choices}</span>
                      <span>{pad(keys.length)}</span>
                    </div>{" "}
                    {keys.length ? (
                      keys.map((k) => (
                        <div key={k} className="row two v">
                          <span>{c.presets[k].name.toUpperCase()}</span>
                          <span>{c.presets[k].tag.toUpperCase()}</span>
                        </div>
                      ))
                    ) : (
                      <div className="c dim e6">
                        {T.tray.empty[0]}
                        <br />
                        {T.tray.empty[1]}
                      </div>
                    )}{" "}
                    <div className="sep">{SEP40}</div>
                    <div className="c dim">
                      {T.tray.foot[0]}
                      <br />
                      {T.tray.foot[1]}
                    </div>
                  </div>
                </div>{" "}
                <button className="btn q6go" type="button" data-c="Continue" onClick={() => act.openQuote()}>
                  {(keys.length ? T.tray.cont : T.tray.open) + " "}
                  <Arrow />
                </button>{" "}
                <p className="q6sv mono">
                  {keys.length ? (
                    <>
                      <span className="dot" />
                      {T.tray.saved}
                      <button type="button" className="q6clr" data-c="Clear" onClick={() => st.set((x) => ({ ...x, saved: {} }))}>
                        {T.tray.clear}
                      </button>
                    </>
                  ) : (
                    T.tray.nothing
                  )}
                </p>
              </aside>{" "}
            </div>
            <div className="q14s">
              <div className="q6h">
                <span className="mono">{T.scaleKicker}</span>
                <h3>
                  {T.scaleTitle[0]}
                  <em>{T.scaleTitle[1]}</em>
                </h3>
              </div>
              <div className="q13sl">
                <div className="q13s">
                  <span className="mono">{T.guests}</span>
                  <QuoteRange st={st} id="q13g" range="gst" mini />
                </div>
                <div className="q13s">
                  <span className="mono">{T.budget}</span>
                  <QuoteRange st={st} id="q13b" range="bud" mini />
                </div>
              </div>
            </div>
          </div>
          <div className="q14r" ref={q14r}>
            <div className="q16s">
              <div className="q6also q16a">
                <span className="mono">{T.alwaysIncluded}</span>
                <ul>
                  {c.teaser.alwaysIncluded.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="q16c" ref={q16c}>
                <span className="mono q16k">{T.ready}</span>
                <ContactCells keys={["quote", "call", "wa", "mail"]} down lab cls="q16g" quote={T.fullBuilder} />
                <p className="mono q14n">
                  <span className="q13c">{prog.n ? T.picked(prog.n) : T.nothingPicked}</span>
                  <br />
                  {T.minutes}
                </p>
              </div>
            </div>
          </div>
        </div>{" "}
        {" "}
        {" "}
        {" "}
        {" "}
      </div>{" "}
      {cellGroup && createPortal(<SwipeStart className="swg sw18" label={T.build} onGo={() => act.openQuote()} />, cellGroup)}
      <span ref={swipeHost} hidden />
    </section>
  );
}
