"use client";
/* #scrim + #mn — the menu panel. Left: the sections (hover → picture, caption,
   blurb and sub-links on the right). Footer: contact cells, swipe-to-start quote
   button and the tools. Behind it a glass shape (.mnbg) whose bottom edge ripples
   when the cells of the bottom bar (.mnf) are hovered. Open state = useCorp().menuOpen. */
import { useEffect, useRef, useState } from "react";
import { useCorp } from "../state/CorpProvider";
import type { MenuItem } from "../content/menu";
import { ContactCells } from "../ui/ContactCells";
import { Arrow } from "../ui/Arrow";
import { Tools } from "./Header";
import { SwipeButton } from "./MobileBar";
import { scramble, scrambleText } from "../lib/text";
import { pad } from "../lib/util";

const T = {
  reach: "Reach me directly · I reply within one working day",
  quote: "Build your quote",
};

type Sub = { label: string; act: string };

const iv = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Glass background: rounded rect whose bottom edge is a damped ripple. */
function useGlass(mn: React.RefObject<HTMLDivElement | null>, bg: React.RefObject<SVGSVGElement | null>, bar: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const m = mn.current,
      sv = bg.current,
      foot = bar.current;
    if (!m || !sv || !foot) return;
    const paths = [...sv.querySelectorAll("path")];
    let W = 0,
      H = 0,
      raf = 0,
      running = false,
      last = 0;
    const R = 14;
    const rip = { x: 0, a: 0, v: 0 };
    const shape = () => {
      const f = (v: number) => v.toFixed(1);
      const { a, x } = rip,
        s = 34;
      let d = `M${R} 0H${W - R}Q${W} 0 ${W} ${R}V${H - R}Q${W} ${H} ${W - R} ${H}`;
      for (let X = W - R; X >= R; X -= 6) {
        const u = (X - x) / s;
        const y = H + a * Math.exp(-u * u) - a * 0.32 * (Math.exp(-((u - 1.9) ** 2)) + Math.exp(-((u + 1.9) ** 2)));
        d += `L${f(X)} ${f(y)}`;
      }
      d += `L${R} ${H}Q0 ${H} 0 ${H - R}V${R}Q0 0 ${R} 0Z`;
      paths.forEach((p) => p.setAttribute("d", d));
    };
    const size = () => {
      W = m.offsetWidth;
      H = m.offsetHeight;
      sv.setAttribute("width", String(W));
      sv.setAttribute("height", String(H + 60));
      shape();
    };
    // Spring: a'' = -300a - 7a'
    const frame = (now: number) => {
      running = false;
      const dt = now - last > 120 ? 1 / 60 : Math.min(0.034, (now - last) / 1000);
      last = now;
      rip.v += (-300 * rip.a - 7 * rip.v) * dt;
      rip.a += rip.v * dt;
      shape();
      if (Math.abs(rip.a) > 0.03 || Math.abs(rip.v) > 0.05) kick();
      else {
        rip.a = 0;
        rip.v = 0;
        shape();
      }
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };
    const offs = [...foot.querySelectorAll<HTMLElement>(".gc")].map((c) => {
      const hit = (k: number) => {
        const mr = m.getBoundingClientRect(),
          r = c.getBoundingClientRect();
        rip.x = r.left + r.width / 2 - mr.left;
        rip.v += k;
        kick();
      };
      const enter = () => {
        if (matchMedia("(hover:hover)").matches) hit(c.classList.contains("gq") ? 55 : 95);
      };
      const leave = () => hit(-60);
      const touch = () => hit(95);
      c.addEventListener("mouseenter", enter);
      c.addEventListener("mouseleave", leave);
      c.addEventListener("touchstart", touch, { passive: true });
      return () => {
        c.removeEventListener("mouseenter", enter);
        c.removeEventListener("mouseleave", leave);
        c.removeEventListener("touchstart", touch);
      };
    });
    const ro = new ResizeObserver(size);
    ro.observe(m);
    const t = setTimeout(size, 300);
    return () => {
      offs.forEach((f) => f());
      ro.disconnect();
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [mn, bg, bar]);
}

export function Menu() {
  const { content, menuOpen, setMenu, act, scrollTo, img, rootEl } = useCorp();
  const ct = content.contact;
  const items = content.menu.items;
  const mn = useRef<HTMLDivElement>(null);
  const bg = useRef<SVGSVGElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const hovered = useRef(0);
  const [cur, setCur] = useState(0);
  /** The sub-links of the first panel carry --i (stagger) until the panel changes. */
  const [initial, setInitial] = useState(true);
  useGlass(mn, bg, bar);

  const subs = (m: MenuItem): Sub[] => {
    if (m.id === "services") return content.services.map((s, i) => ({ label: s.title, act: "svc:" + i }));
    if (m.id === "faq") return content.faq.map((g, k) => ({ label: g.category, act: "fq:" + k }));
    return (m.links ?? []).map((l) => ({ ...l, label: l.label.replace("{phone}", ct.disp).replace("{mail}", ct.mail) }));
  };

  const show = (k: number) => {
    if (k !== cur) setInitial(false);
    setCur(k);
  };

  /** Close the menu, then run the link's action. */
  const run = (spec: string) => {
    const [t, x] = spec.split(":");
    const go = () => {
      if (t === "go") scrollTo(x);
      else if (t === "svc") act.serviceGo(+x);
      else if (t === "flt") {
        act.workFilter(x);
        scrollTo("work");
      } else if (t === "q") act.openQuote();
      else if (t === "fq") act.faqGo(+x);
      else if (t === "case") act.openCase(+x);
      else if (t === "tel") location.href = "tel:" + ct.tel;
      else if (t === "mail") location.href = "mailto:" + ct.mail;
      else if (t === "wa") open("https://wa.me/" + ct.wa, "_blank");
    };
    setMenu(false);
    setTimeout(go, 260);
  };
  const onAct = (spec: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    run(spec);
  };

  // On open: scramble the section names one after another.
  useEffect(() => {
    if (!menuOpen) return;
    const bs = mn.current ? [...mn.current.querySelectorAll(".mDl b")] : [];
    const timers = bs.map((b, k) => setTimeout(() => scrambleText(b), 80 + k * 40));
    return () => timers.forEach(clearTimeout);
  }, [menuOpen]);

  // Escape closes the menu (unless an overlay above it handles the key).
  useEffect(() => {
    if (!menuOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const r = rootEl();
      if (r?.querySelector("#lb.on, #qm.on, #cs.on")) return;
      setMenu(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [menuOpen, rootEl, setMenu]);

  const m = items[cur];
  const sl = subs(m);
  /** --i of the footer: after the section links and the first panel's sub-links. */
  const n0 = items.length + subs(items[0]).length;
  return (
    <>
      <div id="scrim" onClick={() => setMenu(false)} />
      <div id="mn" data-mv="D" aria-hidden={!menuOpen} className="mn16" ref={mn}>
        <svg className="mnbg" aria-hidden="true" ref={bg}>
          <defs>
            <linearGradient id="mnbs" x1="0" y1="0" x2=".4" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".5" />
              <stop offset=".3" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <filter id="mnbr" x="-2%" y="-2%" width="104%" height="104%">
              <feMorphology in="SourceAlpha" operator="erode" radius="1" result="e" />
              <feComposite in="SourceAlpha" in2="e" operator="out" result="r" />
              <feMorphology in="SourceAlpha" operator="erode" radius="8" result="e2" />
              <feGaussianBlur in="e2" stdDeviation="8" result="b2" />
              <feComposite in="SourceAlpha" in2="b2" operator="out" result="r2" />
              <feFlood floodColor="#fff" floodOpacity=".8" />
              <feComposite in2="r" operator="in" result="rim" />
              <feFlood floodColor="#fff" floodOpacity=".3" />
              <feComposite in2="r2" operator="in" result="bev" />
              <feMerge>
                <feMergeNode in="bev" />
                <feMergeNode in="rim" />
              </feMerge>
            </filter>
          </defs>
          <path className="b0" />
          <path className="b1" style={{ fill: "url(#mnbs)" }} />
          <path className="b2" filter="url(#mnbr)" />
        </svg>
        <div className="mD">
          <nav className="mDl">
            {items.map((it, k) => (
              <a
                key={it.id}
                data-act={"go:" + it.id}
                data-k={k}
                className={k === cur ? "on" : undefined}
                style={iv(k)}
                onClick={onAct("go:" + it.id)}
                onMouseEnter={(e) => {
                  if (hovered.current === k) return;
                  hovered.current = k;
                  show(k);
                  scramble(e.currentTarget.querySelector("b"));
                }}
                onFocus={() => show(k)}
              >
                <span className="mono">{pad(k + 1)}</span>
                <b data-o={it.label}>{it.label}</b>
                <span className="go mono">→</span>
              </a>
            ))}
          </nav>{" "}
          <div className="mDr">
            <figure className="mDp">
              {/* eslint-disable-next-line @next/next/no-img-element -- sized by the menu CSS */}
              <img id="mPi" alt="" src={img.src(m.img) || undefined} />
              <figcaption className="mono" id="mPc">
                {pad(cur + 1) + " · " + m.label}
              </figcaption>
            </figure>
            <div className="mDi" id="mDi">
              <div className="in" key={cur}>
                <p>{m.blurb}</p>
                <div className="mDs mono">
                  {sl.map((s, j) => (
                    <a key={j} data-act={s.act} style={initial ? iv(items.length + j) : undefined} onClick={onAct(s.act)}>
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="mft">
            <div className="mct mct15">
              <span className="mono">{T.reach}</span>
              <ContactCells keys={["call", "wa", "mail", "quote"]} down lab cls="mng" />
            </div>
            <SwipeButton className="btn sm swq" data-act="q:" label={T.quote} knob={<Arrow />} style={iv(n0)} onClick={onAct("q:")} />
            <Tools i={n0 + 1} />
          </div>
        </div>
        <div className="mnf" ref={bar}>
          <span className="mono mnfk">{T.reach}</span>
          <ContactCells keys={["call", "wa", "mail", "quote"]} down cls="mng2" />
        </div>
      </div>
    </>
  );
}
