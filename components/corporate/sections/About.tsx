"use client";
/* #about — portrait + text. Desktop: the text column follows the scroll next to
   the (taller) portrait. Mobile: the portrait's overlay fades in via --rv. */
import { useEffect, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { SplitWords } from "../ui/SplitText";
import { CorpImg } from "../ui/CorpImg";
import { useOffView } from "./Clients";
import { clamp, isMob } from "../lib/util";

const T = {
  label: " About",
  name: "Milo Weiler",
  place: "Antwerp · Brussels",
  based: "Based in",
  across: "Working across",
  languages: "Languages",
  also: "Also",
  alsoText: "Set photography and fine art at ",
  site: "miloweiler.com",
};

export function About() {
  const { content, rootEl } = useCorp();
  const a = content.about;
  const h = content.headings.about;
  const sec = useOffView<HTMLElement>();
  const ab = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLElement>(null);
  const txt = useRef<HTMLDivElement>(null);

  // abFollow: runs on scroll while the section is near the viewport.
  useEffect(() => {
    const box = ab.current,
      f = fig.current,
      t = txt.current,
      s = sec.current;
    if (!box || !f || !t || !s) return;
    let hh = 0;
    const follow = () => {
      if (isMob()) {
        t.style.transform = "";
        const r = f.getBoundingClientRect(),
          vh = innerHeight;
        f.style.setProperty("--rv", clamp(1 - (r.top - vh * 0.15) / (vh * 0.6)).toFixed(3));
        return;
      }
      const root = rootEl();
      hh = hh || (root ? parseFloat(getComputedStyle(root).getPropertyValue("--hh")) : 0) || 64;
      const d = f.offsetHeight - t.offsetHeight;
      if (d <= 0) {
        t.style.transform = "";
        return;
      }
      const top = box.getBoundingClientRect().top;
      t.style.transform = `translateY(${clamp(hh + 30 - top, 0, d).toFixed(1)}px)`;
    };
    let near = false,
      queued = false,
      raf = 0;
    const run = () => {
      queued = false;
      follow();
    };
    const kick = () => {
      if (near && !queued) {
        queued = true;
        raf = requestAnimationFrame(run);
      }
    };
    const io = new IntersectionObserver(
      (es) => {
        near = es[0].isIntersecting;
        kick();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(s);
    const onResize = () => {
      near = true;
      kick();
    };
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", onResize);
    const t0 = setTimeout(follow, 500);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(t0);
      removeEventListener("scroll", kick);
      removeEventListener("resize", onResize);
    };
  }, [rootEl, sec]);

  return (
    <section className="sec wrap" id="about" data-v="A" ref={sec}>
      {" "}
      <div className="ab" ref={ab}>
        {" "}
        <figure className="abp" ref={fig}>
          <CorpImg id={a.img} alt={a.alt} />
          <div className="abo" aria-hidden="true">
            <div className="lbl mono">
              <b>(07)</b>
              {T.label}
            </div>
            <p className="h2">
              {h[0]}
              <em>{h[1]}</em>
              {h[2]}
            </p>
          </div>
          <figcaption className="mono">
            <span>{T.name}</span>
            <span>{T.place}</span>
          </figcaption>
        </figure>{" "}
        <div className="abt" ref={txt}>
          {" "}
          <div className="lbl mono">
            <b>(07)</b>
            {T.label}
          </div>{" "}
          <h2 className="h2 sp" style={{ marginBottom: "34px" }}>
            <SplitWords parts={[h[0], { em: h[1] }, h[2]].filter((x) => x !== "")} />
          </h2>{" "}
          <div className="txt r">
            <p>{a.p1}</p>
            <p>{a.p2}</p>
          </div>{" "}
          <div className="abf r">
            {" "}
            <div>
              <span className="mono">{T.based}</span>
              {a.based}
            </div>{" "}
            <div>
              <span className="mono">{T.across}</span>
              {a.across}
            </div>{" "}
            <div>
              <span className="mono">{T.languages}</span>
              {a.languages}
            </div>{" "}
            <div>
              <span className="mono">{T.also}</span>
              {T.alsoText}
              <a className="ul" href={content.links.private}>
                {T.site}
              </a>
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
