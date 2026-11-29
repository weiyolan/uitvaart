/* Word-by-word reveal (.sp): every word becomes <span class="sw"><span>word</span></span>
   with a staggered transition delay, across nested <em> parts — the same DOM the
   design's splitH() produced, rendered on the server. */
import { Fragment, type ReactNode } from "react";
import type { Heading as HeadingParts } from "../content/types";

type Part = string | { em: string };

function words(text: string, start: number): [ReactNode[], number] {
  const out: ReactNode[] = [];
  let k = start;
  for (const w of text.split(/(\s+)/)) {
    if (!w) continue;
    if (/^\s+$/.test(w)) {
      out.push(" ");
      continue;
    }
    out.push(
      <span className="sw" key={k}>
        <span style={{ transitionDelay: `${k * 0.05}s` }}>{w}</span>
      </span>,
    );
    k++;
  }
  return [out, k];
}

/** Renders parts (plain text and {em} accents) as split words. */
export function SplitWords({ parts }: { parts: Part[] }) {
  const out: ReactNode[] = [];
  let k = 0;
  parts.forEach((p, i) => {
    const [w, n] = words(typeof p === "string" ? p : p.em, k);
    k = n;
    out.push(typeof p === "string" ? <Fragment key={i}>{w}</Fragment> : <em key={i}>{w}</em>);
  });
  return <>{out}</>;
}

/** Section heading "before *accent* after" with the word reveal. */
export function SplitHeading({ h, className = "h2 sp", as: Tag = "h2", id }: { h: HeadingParts; className?: string; as?: "h2" | "h3" | "p"; id?: string }) {
  const parts: Part[] = [h[0], { em: h[1] }, h[2]].filter((p) => (typeof p === "string" ? p !== "" : true));
  return (
    <Tag className={className} id={id}>
      <SplitWords parts={parts} />
    </Tag>
  );
}
