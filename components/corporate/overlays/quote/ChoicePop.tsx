"use client";
/* A choice group with an explanation popover under it (steps 3–4 of the quote
   builder, the design's .ch.pc + .qpop): clicking an answer shows what it
   means; for checkboxes every checked answer is shown. The popover body swaps
   with a short fade (.swp) and its arrow points at the shown label (--cx). */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { pad } from "../../lib/util";
import { useCorp } from "../../state/CorpProvider";

export type PopBody = { ti: string; ds?: string; ft?: string; tg?: string };
export type PopOption = { key: string; value: string; id?: string; disabled?: boolean; o: ReactNode; body: PopBody };

type Props = {
  k: string;
  cls: string;
  type: "radio" | "checkbox";
  name: string;
  opts: PopOption[];
  checked: (key: string) => boolean;
  onChange: (key: string, checked: boolean) => void;
  /** Small text of the field label (shown when an answer has no footer). */
  note?: string;
  /** Changes on a builder reset: closes the popover (its last body stays, like the design). */
  resetKey?: number;
};

const ucf = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function ChoicePop({ k, cls, type, name, opts, checked, onChange, note, resetKey }: Props) {
  const T = useCorp().content.quoteUi.builder;
  const ch = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState<string[]>([]);
  /** Shown answers with their state at click time. */
  const [body, setBody] = useState<[string, boolean][]>([]);
  const [op, setOp] = useState(false);
  const [swp, setSwp] = useState(false);
  const live = useRef({ checked, opts, op });
  useLayoutEffect(() => {
    live.current = { checked, opts, op };
  });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [lastReset, setLastReset] = useState(resetKey);
  if (lastReset !== resetKey) {
    setLastReset(resetKey);
    setOp(false);
    setShow([]);
  }

  const onClick = (e: React.MouseEvent) => {
    const i = (e.target as Element).closest("input");
    if (!i) return;
    const key = live.current.opts.find((o) => o.value === i.value)?.key ?? "";
    timers.current.push(
      setTimeout(() => {
        const L = live.current;
        const items = type === "checkbox" ? L.opts.filter((o) => L.checked(o.key)).map((o) => o.key) : [key];
        if (!items.length) {
          setOp(false);
          setShow([]);
          return;
        }
        setShow(items);
        const snap = items.map((x): [string, boolean] => [x, L.checked(x)]);
        if (L.op) {
          setSwp(true);
          timers.current.push(
            setTimeout(() => {
              setBody(snap);
              setSwp(false);
            }, 160),
          );
        } else {
          setBody(snap);
          requestAnimationFrame(() => setOp(true));
        }
      }, 0),
    );
  };

  // Arrow under the shown label.
  useLayoutEffect(() => {
    const aim = () => {
      const l = ch.current?.querySelector("label.shw");
      if (!l || !ch.current || !pop.current) return;
      const a = l.getBoundingClientRect();
      const b = ch.current.getBoundingClientRect();
      pop.current.style.setProperty("--cx", (a.left - b.left + a.width / 2).toFixed(1) + "px");
    };
    aim();
    addEventListener("resize", aim);
    return () => removeEventListener("resize", aim);
  }, [show]);

  return (
    <>
      <div ref={ch} className={cls} data-k={k} onClick={onClick}>
        {" "}
        {opts.flatMap((o, n) => [
          <label key={o.key} id={o.id} className={show.includes(o.key) ? "shw" : undefined}>
            <input type={type} name={name} value={o.value} checked={checked(o.key)} disabled={o.disabled} onChange={(e) => onChange(o.key, e.target.checked)} />
            <span className="o">
              <span className="pn mono">{pad(n + 1)}</span>
              {o.o}
            </span>
          </label>,
          " ",
        ])}
      </div>
      <div ref={pop} className={"qpop" + (op ? " op" : "")}>
        <div className={"qpi" + (swp ? " swp" : "")}>
          {body.map(([key, sel]) => {
            const idx = opts.findIndex((o) => o.key === key);
            const o = opts[idx];
            if (!o) return null;
            const { ti, ds = "", ft = "", tg = "" } = o.body;
            const d = ds.trim();
            return (
              <div className="qpx" key={key}>
                <span className="qpk mono">
                  <i />
                  {`${pad(idx + 1)} · ${sel ? T.selected : T.notSelected}`}
                </span>
                <b>{ti}</b>
                {d && <p>{ucf(d) + (/[.!?]$/.test(d) ? "" : ".")}</p>}
                <div className="qpf mono">
                  {ft ? <span>{ft}</span> : note ? <span>{note}</span> : null}
                  {tg && !ft ? <span className="qpt">{tg}</span> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
