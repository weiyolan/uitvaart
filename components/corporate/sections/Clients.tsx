"use client";
/* #clients — heading + two logo marquees (CSS animation). Each track holds the
   list twice for a seamless loop; the second row starts at the sixth logo. */
/* eslint-disable @next/next/no-img-element -- the marquee CSS sizes the logos */
import { useEffect, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import type { Client } from "../content/types";

/** Toggles .ofv on a section while it is far off-screen (pauses its CSS animations). */
export function useOffView<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("ofv", !e.isIntersecting)), { rootMargin: "250px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

function Track({ id, logos }: { id: string; logos: Client[] }) {
  return (
    <div className="mqt" id={id}>
      {[...logos, ...logos].map((l, k) => (
        <span key={k}>
          <img src={l.logo} alt={l.name} className={l.shape || ""} />
        </span>
      ))}
    </div>
  );
}

export function Clients() {
  const { content } = useCorp();
  const ref = useOffView<HTMLElement>();
  const logos = content.clients;
  const second = [...logos.slice(5), ...logos.slice(0, 5)];
  return (
    <section className="band" id="clients" data-v="B" ref={ref}>
      {" "}
      <div className="bandh wrap">
        {" "}
        <div>
          <div className="lbl mono">
            <b>(02)</b>
            {" Clients"}
          </div>
          <SplitHeading h={content.headings.clients} />
        </div>{" "}
      </div>{" "}
      <div className="bandB">
        <div className="mqv big">
          <Track id="mqB1" logos={logos} />
        </div>
        <div className="mqv big rev">
          <Track id="mqB2" logos={second} />
        </div>
      </div>{" "}
    </section>
  );
}
