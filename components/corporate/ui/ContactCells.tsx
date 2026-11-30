"use client";
/* Group of "goo" contact cells: call / WhatsApp / e-mail / quote. Same DOM as
   the design's gcGroup(); the spring physics live in fx/contact-cells.ts. */
import { useEffect, useId, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { registerCell, setGroupDir } from "../fx/contact-cells";

export type CellKey = "call" | "wa" | "mail" | "quote";

export type ContactCellsProps = {
  keys: CellKey[];
  /** Extra class on the group (zrc, g18 …). */
  cls?: string;
  /** Vertical stack. */
  col?: boolean;
  /** Bubble opens below/above instead of beside. */
  down?: boolean;
  /** 1 = bubble right / below, -1 = left / above. */
  dir?: 1 | -1;
  /** Above this viewport width the bubble flips to -1. */
  dirAt?: number;
  /** Small mono labels under the icons. */
  lab?: boolean;
  /** Quote cell is the compact square variant (approach rail). */
  qcell?: boolean;
  /** Label of the full quote cell. */
  quote?: string;
  /** Rendered first inside the group (the mobile swipe button of #contact / #quote: .swg.sw18). */
  lead?: React.ReactNode;
};

const IC = {
  call: (
    <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4.5 3h3l1.5 4-2 1.3a9 9 0 0 0 4.7 4.7L13 11l4 1.5v3A1.5 1.5 0 0 1 15.5 17 13 13 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z" />
    </svg>
  ),
  mail: (
    <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
      <path d="m3 5.5 7 5.5 7-5.5" />
    </svg>
  ),
  wa: (
    <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M10 3a7 7 0 0 0-6 10.6L3 17l3.5-1A7 7 0 1 0 10 3z" />
      <path
        d="M7.6 7.4c.2-.4.5-.4.7-.4h.4l.7 1.6-.5.7c.4.8 1 1.4 1.8 1.8l.7-.5 1.6.7v.4c0 .3-.2.7-.6.9-.5.2-1.3.2-2.4-.4a6 6 0 0 1-2.3-2.3c-.6-1.1-.4-2-.1-2.5z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  ),
  quote: (
    <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 5h12M4 10h12M4 15h12" />
      <circle cx="7" cy="5" r="1.6" fill="currentColor" />
      <circle cx="13" cy="10" r="1.6" fill="currentColor" />
      <circle cx="9" cy="15" r="1.6" fill="currentColor" />
    </svg>
  ),
};

const MASK = { maskUnits: "userSpaceOnUse", x: "-600", y: "-600", width: "2400", height: "1600" } as const;

function CellSvg({ id }: { id: string }) {
  return (
    <svg className="gcs" aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="s1" />
          <stop offset="1" className="s2" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".12" />
        </linearGradient>
        <mask id={`${id}m`} {...MASK}>
          <rect x="-600" y="-600" width="2400" height="1600" fill="#fff" />
          <path className="gm0" />
        </mask>
        <mask id={`${id}h`} {...MASK}>
          <rect x="-600" y="-600" width="2400" height="1600" fill="#fff" />
          <path className="gm1" />
        </mask>
      </defs>
      <g className="gct">
        <path className="gfh" mask={`url(#${id}h)`} />
        <path className="gfb" mask={`url(#${id}m)`} />
        <path className="gfi" style={{ fill: `url(#${id})` }} />
        <path className="gsh" style={{ fill: `url(#${id}s)` }} />
      </g>
    </svg>
  );
}

export function ContactCells({ keys, cls, col, down, dir = 1, dirAt, lab, qcell, quote, lead }: ContactCellsProps) {
  const { content, act, quote: bridge } = useCorp();
  const ct = content.contact;
  const cm = content.ui.common;
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    const d = Number(g.dataset.dir) || 1;
    const linkFor = (k: "wa" | "mail") => {
      const m = bridge.get().callMessage;
      return k === "wa"
        ? `https://wa.me/${ct.wa}?text=${encodeURIComponent(m)}`
        : `mailto:${ct.mail}?subject=${encodeURIComponent("Planning a call about my event")}&body=${encodeURIComponent(m)}`;
    };
    const offs = [...g.querySelectorAll<HTMLElement>(":scope > .gc")].map((c) =>
      registerCell(c, { dir: d, down: !!down, onQuote: () => act.openQuote(), linkFor }),
    );
    let fit: (() => void) | undefined;
    if (dirAt) {
      fit = () => setGroupDir(g, innerWidth > dirAt ? -1 : 1);
      fit();
      addEventListener("resize", fit);
    }
    return () => {
      offs.forEach((f) => f());
      if (fit) removeEventListener("resize", fit);
    };
  }, [act, bridge, ct, down, dirAt]);

  const D = {
    call: { href: `tel:${ct.tel}`, lab: cm.call, val: ct.disp },
    wa: { href: `https://wa.me/${ct.wa}`, lab: cm.whatsapp, val: `${cm.whatsapp} · ${ct.disp}` },
    mail: { href: `mailto:${ct.mail}`, lab: cm.mail, val: ct.mail },
  };

  const className = "gcg" + (cls ? " " + cls : "") + (col ? " col" : "") + (down ? " down" : "");
  return (
    <div ref={ref} className={className} data-dir={dir}>
      {lead}
      {keys.map((k, i) => {
        const id = `gcgr${uid}${i}`;
        if (k === "quote" && qcell)
          return (
            <div key={k} className="gc gqc" data-k="quote">
              <CellSvg id={id} />
              <button type="button" className="gca" aria-label={cm.quote} data-c="Start">
                {IC.quote}
              </button>
              <button type="button" className="gcb" tabIndex={-1} aria-hidden="true">
                <span>{cm.quote} &rarr;</span>
              </button>
              {lab && (
                <span className="gcl mono" aria-hidden="true">
                  {content.ui.contact.quoteShort}
                </span>
              )}
            </div>
          );
        if (k === "quote")
          return (
            <div key={k} className="gc gq" data-k="quote">
              <CellSvg id={id} />
              <button type="button" className="gca" data-c="Start">
                {IC.quote}
                <span>{quote || cm.quote}</span>
                <i aria-hidden="true">&rarr;</i>
              </button>
            </div>
          );
        const d = D[k];
        const ext = k === "wa" ? { target: "_blank", rel: "noopener" } : {};
        return (
          <div key={k} className="gc" data-k={k}>
            <CellSvg id={id} />
            <a className="gca" href={d.href} aria-label={`${d.lab}: ${d.val}`} data-c={d.lab} {...ext}>
              {IC[k]}
            </a>
            <a className="gcb" href={d.href} tabIndex={-1} aria-hidden="true" {...ext}>
              <span>{d.val}</span>
            </a>
            {lab && (
              <span className="gcl mono" aria-hidden="true">
                {d.lab}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
