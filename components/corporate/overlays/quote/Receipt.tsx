"use client";
/* The live receipt (#rcpt): the design's ticket() as data → rows. Rows are
   grouped (rcGrp: .sa = header / footer, .gx = an empty group), the hovered
   field's rows and group light up (.hl), and rows whose content changed flash.
   A changed row is a new element (keyed by its content), like the design's
   innerHTML swap, so the flash animation replays. */
import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { QuoteContent } from "../../content/quote";
import { fill, type QuoteUiTexts } from "../../content/ui";
import { useCorp } from "../../state/CorpProvider";
import { amt, amt0, clampHours, type Estimate } from "../../quote/pricing";
import type { Answers } from "../../quote/store";

/** Field → receipt row id (the design's tid()) and row id → group number. */
export const GRP: Record<string, string> = {
  type: "02", event: "02", date: "02", loc: "02", trv: "03", ph: "04", r1: "04", r2: "04", gal: "04", vid: "05",
  x1: "06", x2: "06", x3: "06", x4: "06", x5: "06", lic: "07", wv: "07", bud: "01", pn: "01", ro: "01", gst: "02", co: "01", em: "01", ag: "01",
};

type Node = { cls: string; id?: string; g?: string; style?: CSSProperties; sig: string; children: ReactNode; grpText?: string };

const HID = "· · ·";
const SEP = "-".repeat(60);
const SEP2 = "=".repeat(60);

type TicketTexts = QuoteUiTexts["ticket"] & { vat: string };

function build(e: Estimate, o: Answers, c: QuoteContent, stamp: { ref: string; d: string; t: string }, disp: string, T: TicketTexts): Node[] {
  const rushLine = fill(T.rush, { p: c.pricing.rushPerDay });
  const N: Node[] = [];
  const d = e.days;
  const ph = e.photo;
  const vi = e.video;
  const M = (n: number, flat?: boolean) => (flat ? amt(n) : HID);
  const qty = String(d * e.factor).replace(".", ",");
  const hl = clampHours(o.hours) + "H A DAY";
  const Q = (v: string | number) => ({ vq: String(v) });
  type Cell = string | number | { vq: string };
  const cell = (v: Cell) => (typeof v === "object" ? <b className="vq">{v.vq}</b> : v);
  const push = (n: Omit<Node, "sig"> & { sig?: unknown }) => N.push({ ...n, sig: JSON.stringify([n.cls, n.sig ?? null]) });
  const R = (a: string, q: Cell, b: string, kind: string, id: string) =>
    push({
      cls: `row ${kind}`,
      id,
      sig: [a, q, b],
      children: (
        <>
          <span>{a}</span>
          <span>{kind === "e" ? "–" : cell(q)}</span>
          <span>{kind === "e" ? "–,––" : b}</span>
        </>
      ),
    });
  const I = (a: string, v: string, id: string) =>
    push({ cls: `row two${v ? " v" : " e"}`, id, sig: [a, v], children: (<><span>{a}</span><span>{v ? v : <i className="bl" />}</span></>) });
  const S = (t: string) => push({ cls: "sub", sig: t, children: t });
  const GH = (n: string, t: string, v: string | null, id: string) =>
    push({ cls: "grp", g: id, grpText: n + t + (v ?? ""), sig: [n, t, v], children: (<><span className="gn">{n}</span><span>{t}</span><span>{v == null ? "" : v}</span></>) });
  const SH = (t: string) => push({ cls: "sh", sig: t, children: t });
  const two = (a: ReactNode, b: ReactNode, sig: unknown, extra = "", id?: string) =>
    push({ cls: "row two" + extra, id, sig, children: (<><span>{a}</span><span>{b}</span></>) });
  const sep = (s: string) => push({ cls: "sep", sig: s, children: s });
  const div = (cls: string, children: ReactNode, sig: unknown, style?: CSSProperties) => push({ cls, children, sig, style });
  const up = (s: string) => s.toUpperCase();

  div("c hd1", T.hd, 0);
  div("c dim", (<>{T.dim[0]}<br />{T.dim[1]}<br />{`TEL ${disp}${T.vat}`}</>), disp);
  sep(SEP);
  two(T.req, stamp.ref, stamp.ref);
  two(`DATE ${stamp.d}`, `TIME ${stamp.t}`, [stamp.d, stamp.t]);
  sep(SEP2);
  div("key", (<><span><i className="kb" />{T.key[0]}</span><span><i className="kv" />{T.key[1]}</span><span><i className="ke" />{T.key[2]}</span></>), 0);

  GH("01", "CLIENT", null, "g8");
  I("NAME", up(o.pname), "pn");
  I("ROLE", up(o.role), "ro");
  I("COMPANY", up(o.company), "co");
  I("E-MAIL", up(o.email), "em");
  I("ON BEHALF OF A CLIENT", o.agency ? "YES" : "", "ag");
  I("BUDGET", up(o.budget), "bud");

  GH("02", "EVENT", null, "g1");
  I("TYPE", up(o.type), "type");
  I("NAME", up(o.event), "event");
  I("DATE", o.date && o.dateOk ? o.date : "", "date");
  I("VENUE", up(o.loc), "loc");
  I("GUESTS", up(o.guests), "gst");
  two("DURATION", `${d} × ${hl}`, [d, hl], " v", "dur");

  GH("03", "PREPARATION & TRAVEL", o.abroad ? M(e.trv + e.prep) : "–", "g2");
  R("TRAVEL DAY · 50%", Q("0,5"), M(e.trv), o.abroad ? "v" : "e", "trv");
  R("ON-SITE PREPARATION", Q("0,5"), M(e.prep), o.abroad ? "v" : "e", "prep");

  GH("04", "PHOTOGRAPHY", ph ? M(e.pSub) : "–", "g3");
  push({ cls: "row hdr", sig: 0, children: (<><span>DESCRIPTION</span><span>QTY</span><span>EUR</span></>) });
  SH("PRODUCTION");
  R("COVERAGE · " + hl, Q(qty), M(e.pCov), ph ? "b" : "e", "ph");
  R("EQUIPMENT & SOFTWARE", d, M(e.pEq), ph ? "b" : "e", "eq");
  SH("POST-PRODUCTION");
  R("CULLING & GRADING 1:1", Q(qty), M(e.pPost), ph ? "b" : "e", "post");
  R(c.rush[0].receipt, Q(d), M(e.pR1, true), e.rush1 ? "v" : "e", "r1");
  if (e.rush1) S(rushLine);
  R(c.rush[1].receipt, Q(d), M(e.pR2, true), e.rush2 ? "v" : "e", "r2");
  if (e.rush2) S(rushLine);
  const sp = c.speed.find((x) => x.key === e.speedKey) ?? c.speed[0];
  R(sp.receipt, 1, e.speedPrice ? M(e.speedPrice, true) : "INCL.", ph ? (e.speedPrice ? "v" : "b") : "e", "gal");

  GH("05", "VIDEOGRAPHY", vi ? M(e.vSub) : "–", "g4");
  R("COVERAGE · " + hl, Q(qty), M(e.vCov), vi ? "v" : "e", "vid");
  R("EQUIPMENT & SOFTWARE", d, M(e.vEq), vi ? "v" : "e", "veq");
  const exs = o.extras ? o.extras.split(", ") : [];
  const X = (rid: string) => {
    const x = c.extras.find((y) => y.rid === rid);
    return !!x && exs.includes(x.value);
  };
  if (X("x3")) R("EDIT & GRADING", 1, "QUOTE", vi ? "v" : "e", "vpost");
  else R("RAW FOOTAGE ONLY", 1, "0,00", vi ? "v" : "e", "vpost");

  GH("06", "DELIVERABLES & EXTRAS", exs.length ? "ON QUOTE" : "–", "g5");
  SH("DELIVERABLES");
  c.extras.filter((x) => x.group === "deliverables").forEach((x) => R(x.receipt, 1, "QUOTE", X(x.rid) ? "v" : "e", x.rid));
  SH("EXTRA SCOPE");
  c.extras.filter((x) => x.group === "scope").forEach((x) => R(x.receipt, 1, "QUOTE", X(x.rid) ? "v" : "e", x.rid));

  GH("07", "LICENCE & CREDIT", M(e.pL + e.pW + e.vL + e.vW), "g6");
  const lic = c.lic.find((l) => l.value === o.lic) ?? c.lic[0];
  const lp = e.licFactor;
  const wp = e.waiverFactor;
  const wv = e.waiver;
  if (ph) SH("PHOTO · % OF PHOTO SUBTOTAL");
  R("LICENCE · " + lic.receipt, Q(lp * 100 + "%"), lp ? M(e.pL) : "INCL.", ph ? (lp ? "v" : "b") : "e", "lic");
  if (ph) S(lic.receiptSub);
  R("ATTRIBUTION WAIVER", Q(wp * 100 + "%"), M(e.pW), ph && wv ? "v" : "e", "wv");
  if (ph) S(wv ? "PUBLISH WITHOUT CREDIT" : "CREDIT: © MILO WEILER");
  if (vi) {
    SH("VIDEO · % OF VIDEO SUBTOTAL");
    R("LICENCE · " + lic.receipt, Q(lp * 100 + "%"), lp ? M(e.vL) : "INCL.", lp ? "v" : "b", "vlic");
    R("ATTRIBUTION WAIVER", Q(wp * 100 + "%"), M(e.vW), wv ? "v" : "e", "vwv");
  }

  GH("08", "TRAVEL COSTS", "ON INVOICE", "g7");
  R("MILEAGE · €0,4327/KM", "–", "INVOICE", "b", "mil");
  R("PARKING · PUBLIC TRANSPORT", "–", "INVOICE", "b", "park");

  sep(SEP2);
  div("c dim", "YOUR ESTIMATE · EXCL. VAT", 1);
  push({ cls: "dh" + (o.type ? "" : " e"), id: "est", sig: e.lo, children: (<><small>FROM</small>{` €${amt0(e.lo)}`}</>) });
  two("PROJECTS LIKE THIS", `€${amt0(e.lo)} – €${amt0(e.hi)}`, [e.lo, e.hi]);
  div("c dim", (<>I TAILOR EVERY QUOTE TO YOUR<br />SCOPE AND YOUR BUDGET</>), 2, { marginTop: 6 });
  if (o.budget && o.budget !== c.budget.offLabel && e.verdict) two("BUDGET CHECK", T.verdict[e.verdict], e.verdict, " " + e.verdict, "vd");
  two("DEPOSIT ON APPROVAL", "30%", 0);
  two("BALANCE · 14 DAYS AFTER", "70%", 0);
  sep(SEP);
  sep(SEP);
  div("c dim", (<>INDICATIVE ESTIMATE · EXCL. VAT<br />EXACT QUOTATION FOLLOWS<br />PERSONAL REPLY WITHIN 1 WORKING DAY</>), 3);
  div("bar", null, 0);
  div("c", `*${stamp.ref}*`, stamp.ref);
  div("c", <span className="inv">THANK YOU · DANK U · MERCI</span>, 4, { marginTop: 12 });
  div("c dim", "PLEASE KEEP THIS TICKET", 5, { marginTop: 8 });
  div("stampR", "SENT TO MILO", 6);

  // rcGrp: header (first 7) and footer (from the last separator) are "always shown".
  const has = (n: Node, k: string) => n.cls.split(" ").includes(k);
  let ls = -1;
  N.forEach((x, i) => {
    if (has(x, "sep")) ls = i;
  });
  N.forEach((x, i) => {
    if (i < 7 || (i >= ls && ls > 7)) x.cls += " sa";
  });
  // A group whose rows are all "not chosen" folds (.gx), except CLIENT / EVENT.
  for (let i = 0; i < N.length; i++) {
    if (!has(N[i], "grp")) continue;
    const g: Node[] = [];
    for (let j = i + 1; j < N.length && !has(N[j], "grp") && !has(N[j], "sep"); j++) g.push(N[j]);
    const rows = g.filter((x) => has(x, "row") && !has(x, "hdr"));
    if (rows.length && rows.every((x) => has(x, "e")) && !/EVENT|CLIENT/.test(N[i].grpText ?? "")) g.forEach((x) => (x.cls += " gx"));
  }
  return N;
}

type Props = {
  est: Estimate;
  answers: Answers;
  content: QuoteContent;
  stamp: { ref: string; d: string; t: string };
  disp: string;
  /** Highlighted row id. */
  hl: string | null;
  /** After a repaint with changed rows: the first flashed row (null when nothing flashed). */
  onPaint: (rc: HTMLDivElement, first: HTMLElement | null) => void;
};

export const Receipt = memo(function Receipt({ est, answers, content, stamp, disp, hl, onPaint }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const corp = useCorp().content;
  const T = { ...corp.quoteUi.ticket, vat: corp.business.vat ? ` · ${corp.business.vat}` : "" };
  const nodes = build(est, answers, content, stamp, disp, T);
  const sigs = new Map<string, string>();
  nodes.forEach((n) => n.id && sigs.set(n.id, n.sig));
  const key = nodes.map((n) => n.sig).join("|");
  // Rows that changed since the last paint (and are not "not chosen") flash (derived state).
  const [snap, setSnap] = useState<{ key: string; sigs: Map<string, string>; flash: Set<string>; first: boolean }>(() => ({ key, sigs, flash: new Set(), first: true }));
  if (snap.key !== key) {
    const flash = new Set<string>();
    sigs.forEach((v, id) => {
      const o = snap.sigs.get(id);
      if (o !== undefined && o !== v && !nodes.find((n) => n.id === id)!.cls.split(" ").includes("e")) flash.add(id);
    });
    setSnap({ key, sigs, flash, first: false });
  }
  const flash = snap.flash;
  const hlG = hl ? GRP[hl] : undefined;

  const onPaintRef = useRef(onPaint);
  useLayoutEffect(() => {
    onPaintRef.current = onPaint;
  });
  const first = snap.first;
  useLayoutEffect(() => {
    const rc = ref.current!;
    onPaintRef.current(rc, first ? null : rc.querySelector<HTMLElement>(".flash"));
  }, [key, first]);

  return (
    <div className="rcpt" id="rcpt" ref={ref}>
      {nodes.map((n, i) => {
        let cls = n.cls;
        if (n.id && flash.has(n.id)) cls += " flash";
        if (hl && ((n.id && n.id === hl) || (n.g && n.grpText?.startsWith(hlG ?? "-")))) cls += " hl";
        const k = (n.id ?? n.g ?? "n" + i) + ":" + n.sig;
        return (
          <div key={k} className={cls} data-id={n.id} data-g={n.g} style={n.style}>
            {n.children}
          </div>
        );
      })}
    </div>
  );
});
