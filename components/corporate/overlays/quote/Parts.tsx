"use client";
/* Smaller pieces of the quote builder: the licence / credit info cards under
   the step-4 sliders, the live contact ticket (.ctl) and the printed order
   labels of the sent state. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { scrambleText } from "../../lib/text";
import { pad, prefersReducedMotion } from "../../lib/util";
import type { QuoteRows } from "../../state/quote-bridge";
import type { Answers } from "../../quote/store";
import { restartClass } from "./slider-core";

export type Info = { t: string; d: string; p: number; n: string };

/** Info card (#s4li / #s4wi): replays its entrance on every new `seq` and counts the percentage up from `from`. */
export function S4Info({ id, info, from, seq, dim, wvp, hidden }: { id: string; info: Info; from: number; seq: number; dim: boolean; wvp?: boolean; hidden?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = box.current!;
    b.classList.toggle("dim", dim);
    if (wvp !== undefined) b.classList.toggle("wvp", wvp);
    if (hidden !== undefined) b.setAttribute("aria-hidden", hidden ? "true" : "false");
  }, [dim, wvp, hidden]);
  useLayoutEffect(() => {
    restartClass(box.current!, "in");
    if (!info.p) return;
    const n = num.current!;
    const t0 = performance.now();
    let raf = 0;
    const tk = (t: number) => {
      const k = Math.min(1, (t - t0 - 260) / 600);
      if (k < 0) {
        raf = requestAnimationFrame(tk);
        return;
      }
      n.textContent = "+" + Math.round(from + (info.p - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tk);
    };
    raf = requestAnimationFrame(tk);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one entrance per seq
  }, [seq]);
  return (
    <div ref={box} className="s4i" id={id}>
      <div className="s4a" key={"a" + seq}>
        <span className="s4t">{info.t}</span>
        <p className="s4d">{info.d}</p>
      </div>
      <div className="s4p" key={"p" + seq}>
        <b>
          <span className="s4n" ref={num}>
            {info.p ? "+" + from : "0"}
          </span>
          %
        </b>
        <span className="mono">{info.n}</span>
      </div>
    </div>
  );
}

const CTL_T = { hd: "Milo Weiler", sub: "Your request · as you fill it in", foot: "The estimate prints with your ticket when you send it" };

/** Live contact ticket next to the receipt (.ctl): filled once the builder was opened; changed values scramble in. */
export function LiveTicket({ rows, shown, live, tearing }: { rows: QuoteRows; shown: boolean; live: boolean; tearing: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!shown) return;
    const prev = last.current;
    const cur = new Map<string, string>();
    rows.forEach(([, rs]) => rs.forEach(([k, v]) => cur.set(k, v ? String(v) : "")));
    if (prev && live)
      cur.forEach((v, k) => {
        if (v && prev.get(k) !== v) {
          const b = ref.current?.querySelector<HTMLElement>(`.ctlr[data-r="${CSS.escape(k)}"] b`);
          if (b) {
            const t = b.firstChild as (Text & { _o?: string }) | null;
            if (t) t._o = undefined;
            scrambleText(b, 1.6);
          }
        }
      });
    last.current = cur;
  }, [rows, shown, live]);
  return (
    <div ref={ref} className={"ctl" + (tearing ? " tear" : "")} aria-live="polite">
      {shown && (
        <div className="ctlp">
          <div className="ctlh">
            <b className="mono">{CTL_T.hd}</b>
            <span className="mono">{CTL_T.sub}</span>
          </div>
          {rows.map(([sec, rs], k) => (
            <div className="ctls" key={sec}>
              <span className="mono ctlk">
                <i>{pad(k + 1)}</i>
                {sec}
              </span>
              {rs.map(([r, v]) => (
                <div key={r} className={"ctlr" + (v ? "" : " em")} data-r={r}>
                  <span className="mono">{r}</span>
                  <b>{v || "–"}</b>
                </div>
              ))}
            </div>
          ))}
          <div className="ctlf mono">{CTL_T.foot}</div>
        </div>
      )}
    </div>
  );
}

/* ---------- sent: order labels ---------- */

export type Order = { no: string; date: string; o: Answers };

const ORDER_T = {
  mine: "Your copy",
  his: "To Milo Weiler · Antwerp",
  from: "From",
  to: "To",
  milo: "Milo Weiler",
  company: "Your company",
  processed: "Processed ",
  reply: "Reply within one working day",
  stamp: ["Processed", "& sent"],
  hours: " hours a day",
  kicker: "Order label",
  title: "Your request has been processed and sent",
  text: "Here is your copy of the order, with every detail and choice you gave me. The same overview also arrives in your inbox.",
};

/** Barcode bars from a seed (deterministic). */
function bars(seed: number) {
  let x = seed;
  const out: number[] = [];
  for (let i = 0; i < 46; i++) {
    x = (x * 9301 + 49297) % 233280;
    out.push(1 + Math.floor((x / 233280) * 3.2));
  }
  return out;
}

function Card({ order, who }: { order: Order; who: "mine" | "his" }) {
  const { o, no } = order;
  const R = (k: string, v: string) => (
    <div className="olr" key={k}>
      <span>{k}</span>
      <b>{v ? v : "–"}</b>
    </div>
  );
  const hrs = o.hours + ORDER_T.hours;
  return (
    <div className={"ol " + who}>
      <div className="olh">
        <span className="mono">{who === "mine" ? ORDER_T.mine : ORDER_T.his}</span>
        <b className="mono">{no}</b>
      </div>
      <div className="olb">
        <div className="olc">
          <div className="olbc" aria-hidden="true">
            {bars((+no.replace(/\D/g, "") % 9973) + 7).map((w, i) => (
              <i key={i} style={{ width: w + "px" }} />
            ))}
            <s />
          </div>
          <span className="mono">{no.replace(/-/g, " ")}</span>
        </div>
        <div className="olf mono">
          <span>{ORDER_T.from}</span>
          <b>{o.company || o.pname || ORDER_T.company}</b>
          <span>{ORDER_T.to}</span>
          <b>{ORDER_T.milo}</b>
        </div>
      </div>
      <div className="olg mono">
        {R("Event", o.type)}
        {R("Name", o.event)}
        {R("Date", o.date)}
        {R("Location", o.loc)}
        {R("Guests", o.guests)}
        {R("Coverage", [o.days ? o.days + (o.days > 1 ? " days" : " day") : "", hrs].filter(Boolean).join(" · "))}
        {R("Capture", [o.mediumName, o.extras].filter(Boolean).join(" · "))}
        {R("Hero rushes", o.rushList.join(" · "))}
        {R("Turnaround", o.speed)}
        {R("Licence", [o.lic, o.credit].filter(Boolean).join(" · "))}
        {R("Budget", o.budget)}
      </div>
      <div className="olt mono">
        <span>{ORDER_T.processed + order.date}</span>
        <span>{ORDER_T.reply}</span>
      </div>
      <i className="olst mono" aria-hidden="true">
        {ORDER_T.stamp[0]}
        <br />
        {ORDER_T.stamp[1]}
      </i>
    </div>
  );
}

/** The two order labels sliding out of the printer slot (phases p1–p5). */
export function OrderStage({ order, phase, inRwrap, top }: { order: Order; phase: number; inRwrap: boolean; top?: number }) {
  const cls = "olsl" + (inRwrap ? " olr" : "") + [1, 2, 3, 4, 5].map((p) => (phase >= p ? " p" + p : "")).join("");
  return (
    <div className={cls} style={inRwrap && top != null ? { top: top + "px" } : undefined}>
      <i className="olslot" aria-hidden="true" />
      <div className="olst2">
        <Card order={order} who="mine" />
        <Card order={order} who="his" />
      </div>
    </div>
  );
}

export function OrderIntro() {
  return (
    <div className="olx">
      <span className="mono olk">{ORDER_T.kicker}</span>
      <b className="olm">{ORDER_T.title}</b>
      <p>{ORDER_T.text}</p>
    </div>
  );
}

/** Order number "MW-261129-1234". */
export function orderNo(d = new Date()) {
  return "MW-" + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + String(1000 + Math.floor(Math.random() * 8999));
}
export const orderDate = (d = new Date()) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
export const RM = prefersReducedMotion;
