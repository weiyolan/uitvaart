"use client";
/* #voices — testimonials: the review player (#rvE) and the list of short quotes
   (.rli). The player starts when it is revealed; picking a review replays it,
   revealing the quote word by word. */
import { Fragment, useEffect, useRef, useState } from "react";
import { useCorp } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import { useOffView } from "./Clients";
import { prefersReducedMotion } from "../lib/util";

const T = {
  label: " Reviews",
  stars: "★★★★★",
  logo: "Client logo",
  photo: "Photo",
  verified: "✓ Verified client",
  // Placeholders the player shows before it first plays.
  tag: "5.0 · Event · Berlin",
  name: "Name Surname",
  role: "Role, Company",
};

/** The quote, one span per word; the words get .on one after another. */
function Quote({ text }: { text: string }) {
  const ref = useRef<HTMLQuoteElement>(null);
  useEffect(() => {
    const ws = ref.current ? [...ref.current.querySelectorAll<HTMLElement>(".w")] : [];
    const rm = prefersReducedMotion();
    const timers = ws.map((w, k) => setTimeout(() => w.classList.add("on"), rm ? 0 : 120 + k * 45));
    return () => timers.forEach(clearTimeout);
  }, []);
  const words = text.trim().split(/\s+/);
  return (
    <blockquote id="eQ" ref={ref}>
      {words.map((w, k) => (
        <Fragment key={k}>
          {k > 0 && " "}
          <span className="w">{w}</span>
        </Fragment>
      ))}
    </blockquote>
  );
}

export function Voices() {
  const { content } = useCorp();
  const reviews = content.reviews;
  const ref = useOffView<HTMLElement>();
  const rv = useRef<HTMLElement>(null);
  const [cur, setCur] = useState(0);
  /** 0 = not played yet; increments on every play (remounts the quote). */
  const [play, setPlay] = useState(0);

  // Reveal (.in) and first play when the player scrolls into view.
  useEffect(() => {
    const el = rv.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          io.disconnect();
          setPlay((p) => p || 1);
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const r = play ? reviews[cur] : undefined;
  return (
    <section className="sec wrap" id="voices" data-v="E" ref={ref}>
      {" "}
      <div className="shead">
        <div>
          <div className="lbl mono">
            <b>(06)</b>
            {T.label}
          </div>
          <SplitHeading h={content.headings.voices} />
        </div>
      </div>{" "}
      <div className="tvE tv on">
        {" "}
        <article className="rv" id="rvE" ref={rv}>
          {" "}
          <div className="rvt">
            <span className="stars">{T.stars}</span>
            <span className="mono mu" id="eTag">
              {r ? "5.0 · " + r.tag : T.tag}
            </span>
            <span className="rlogo mono">{T.logo}</span>
          </div>{" "}
          <div className="qmk">“</div> {r ? <Quote key={play} text={r.quote} /> : <blockquote id="eQ" />}{" "}
          <div className="who">
            <div className="av mono">{T.photo}</div>
            <div>
              <b id="eN">{r ? r.name : T.name}</b>
              <span id="eR">{r ? r.role : T.role}</span>
            </div>
            <span className="mono vf">{T.verified}</span>
          </div>{" "}
        </article>{" "}
        <div className="rlist" id="rlist">
          {reviews.map((x, i) => (
            <button
              key={i}
              className={i === cur ? "rli on" : "rli"}
              onClick={() => {
                setCur(i);
                setPlay((p) => p + 1);
              }}
            >
              <span className="stars">{T.stars}</span>
              <q>{x.short}</q>
              <small>{x.tag}</small>
            </button>
          ))}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
