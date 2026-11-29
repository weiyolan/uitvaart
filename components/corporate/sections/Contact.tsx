"use client";
/* #contact — the dark contact card: heading, lead, the contact cells (with the
   mobile swipe-to-start button) and the footer line with the Brussels clock.
   Also exports <RequestTicket/>: the live request ticket that mirrors the quote
   builder (rendered by the quote builder at the end of #qm .rwrap). */
import { useLayoutEffect, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { useQuoteSnapshot } from "../state/quote-bridge";
import { SplitHeading } from "../ui/SplitText";
import { ContactCells } from "../ui/ContactCells";
import { SwipeButton, SwipeArrow } from "./MobileBar";
import { scrambleText } from "../lib/text";
import { pad } from "../lib/util";

const T = {
  label: " Contact",
  cells: "Call, write or start the quote",
  quote: "Build your quote",
  region: "Antwerp · Brussels · Europe",
  replies: "Replies within one working day",
  wa: "WhatsApp",
  ticketHead: "Your request · as you fill it in",
  ticketFoot: "The estimate prints with your ticket when you send it",
};

export function Contact() {
  const { content, act } = useCorp();
  return (
    <section className="ct5 wrap" id="contact" data-v="C">
      {" "}
      <div className="ctc">
        {" "}
        <div className="ctt">
          {" "}
          <div className="lbl mono">
            <b>(09)</b>
            {T.label}
          </div>{" "}
          <SplitHeading h={content.headings.contact} /> <p className="ctp">{content.contactLead}</p>{" "}
          <div className="ctc14">
            <div className="ctc14r">
              <span className="mono ctc14k">{T.cells}</span>
              <ContactCells
                keys={["quote", "call", "wa", "mail"]}
                down
                lab
                cls="big g18"
                lead={<SwipeButton type="button" className="swg sw18" label={T.quote} knob={<SwipeArrow size={15} />} onClick={() => act.openQuote()} />}
              />
            </div>
          </div>
        </div>{" "}
        <div className="ctf mono">
          <span>{T.region}</span>
          <span className="live">{T.replies}</span>
          <a className="ul" href={`https://wa.me/${content.contact.wa}`} target="_blank" rel="noopener">
            {T.wa}
          </a>
          <span>
            {"BXL "}
            <b className="clk2">--:--</b>
          </span>
        </div>{" "}
      </div>{" "}
    </section>
  );
}

type Scrambling = HTMLElement & { _st?: ReturnType<typeof setInterval> | 0 };

/** One ticket line; a value that changes after the first paint scrambles in. */
function TicketRow({ label, value }: { label: string; value: string }) {
  const b = useRef<HTMLElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = b.current as Scrambling | null;
    if (!el || !value) return;
    // Restart from the new text (a running scramble would restore the old one).
    clearInterval(el._st || undefined);
    el._st = 0;
    scrambleText(el, 1.6);
  }, [value]);
  return (
    <div className={value ? "ctlr" : "ctlr em"} data-r={label}>
      <span className="mono">{label}</span>
      <b ref={b}>{value || "–"}</b>
    </div>
  );
}

/** .ctl — the request as the visitor fills in the quote builder (rows from the quote bridge). */
export function RequestTicket() {
  const { quote } = useCorp();
  const { rows } = useQuoteSnapshot(quote);
  return (
    <div className="ctl" aria-live="polite">
      {rows.length > 0 && (
        <div className="ctlp">
          <div className="ctlh">
            <b className="mono">Milo Weiler</b>
            <span className="mono">{T.ticketHead}</span>
          </div>
          {rows.map(([section, lines], k) => (
            <div className="ctls" key={section}>
              <span className="mono ctlk">
                <i>{pad(k + 1)}</i>
                {section}
              </span>
              {lines.map(([label, value]) => (
                <TicketRow key={label} label={label} value={value ? String(value) : ""} />
              ))}
            </div>
          ))}
          <div className="ctlf mono">{T.ticketFoot}</div>
        </div>
      )}
    </div>
  );
}
