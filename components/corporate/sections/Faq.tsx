"use client";
/* #faq — question groups (.fqg) with accordions (.fi2 → .op) and a side nav
   (#fqn) marking the group at 40% of the viewport. Registers act.faqGo(k). */
import { useState } from "react";
import { useCorp, useCorpAction, useCorpScroll } from "../state/CorpProvider";
import { SplitHeading } from "../ui/SplitText";
import { useOffView } from "./Clients";
import { pad } from "../lib/util";

export function Faq() {
  const { content, scrollTo, resize } = useCorp();
  const groups = content.faq;
  const ref = useOffView<HTMLElement>();
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState(0);

  /** Scroll so group k sits under the header. */
  const goGroup = (k: number) => {
    const g = document.getElementById("fqg" + k);
    if (g) scrollTo(scrollY + g.getBoundingClientRect().top - 90);
  };
  useCorpAction("faqGo", goGroup);

  useCorpScroll(() => {
    const vh = innerHeight;
    let a = 0;
    ref.current?.querySelectorAll(".fqg").forEach((g, k) => {
      if (g.getBoundingClientRect().top < vh * 0.4) a = k;
    });
    setActive(a);
  });

  const toggle = (id: string) => {
    setOpen((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
    setTimeout(resize, 900);
  };

  return (
    <section className="sec wrap" id="faq" ref={ref}>
      {" "}
      <div className="fqw">
        {" "}
        <div className="fql">
          <div className="lbl mono">
            <b>(08)</b>
            {" FAQ"}
          </div>
          <SplitHeading h={content.headings.faq} />
          <nav className="fqn mono" id="fqn">
            {groups.map((g, gi) => (
              <a
                key={gi}
                href={"#fqg" + gi}
                className={gi === active ? "on" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goGroup(gi);
                }}
              >
                <span>{g.category}</span>
                <span>{pad(g.items.length)}</span>
              </a>
            ))}
          </nav>
        </div>{" "}
        <div className="fq" id="fq">
          {groups.map((g, gi) => (
            <div className="fqg" id={"fqg" + gi} key={gi}>
              <h3>
                <span>{g.category}</span>
                <span>{pad(g.items.length)}</span>
              </h3>
              {g.items.map((q, qi) => {
                const id = gi + ":" + qi;
                return (
                  <div className={open.has(id) ? "fi2 op" : "fi2"} key={qi}>
                    <button onClick={() => toggle(id)}>
                      <span>{q.q}</span>
                      <span className="pl" />
                    </button>
                    <div className="acc">
                      <div>
                        <p>{q.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
