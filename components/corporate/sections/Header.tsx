"use client";
/* #hd — the fixed header: wordmark + clock, contact sheet button (mobile), menu
   button, tools (language + light/dark), call / mail chips and the contact button.
   Scroll state: .hide (scrolling down), .sol (past 30px), .dkm (over a dark band). */
import { Fragment, useEffect, useRef, useState } from "react";
import { useCorp, useCorpAction, useCorpScroll } from "../state/CorpProvider";

const T = {
  contactMilo: "Contact Milo",
  contact: "Contact",
  openMenu: "Open menu",
  menu: "Menu",
  close: "Close",
  language: "Language",
  toLight: "Switch to light mode",
  toDark: "Switch to dark mode",
  corporate: "Corporate & Event",
};

const LANGS = ["en", "nl", "fr"] as const;

/** --i stagger var (menu footer copy of the tools). */
const iv = (i: number | undefined): React.CSSProperties | undefined => (i == null ? undefined : ({ "--i": i } as React.CSSProperties));

/** Light/dark toggle; the click is handled by fx/global ([data-modetoggle]). */
export function ModeToggle({ i }: { i?: number }) {
  const { mode } = useCorp();
  const dark = mode === "dark";
  return (
    <button className={dark ? "mtg dk" : "mtg"} data-modetoggle="" aria-label={dark ? T.toLight : T.toDark} data-c="Mode" aria-pressed={dark} style={iv(i)}>
      <svg className="sun" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" />
      </svg>
      <svg className="moon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1z" />
      </svg>
    </button>
  );
}

/** .tools: language links (active one .on) + mode toggle. `i` = first --i index (menu copy). */
export function Tools({ i }: { i?: number }) {
  const { content } = useCorp();
  return (
    <div className="tools">
      <div className="lang mono" role="group" aria-label={T.language}>
        {LANGS.map((l, k) => (
          <a key={l} className={content.lang === l ? "on" : ""} href={content.links.lang[l]} hrefLang={l} style={iv(i == null ? undefined : i + k)}>
            {l.toUpperCase()}
          </a>
        ))}
      </div>
      <ModeToggle i={i == null ? undefined : i + LANGS.length} />
    </div>
  );
}

export function Header() {
  const { content, menuOpen, setMenu, act } = useCorp();
  const ct = content.contact;
  const hd = useRef<HTMLElement>(null);
  const lastY = useRef(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  useCorpAction("contactSheetSync", setSheetOpen);

  // Scroll state (engine upd()).
  useCorpScroll(() => {
    const h = hd.current;
    if (!h) return;
    const y = scrollY;
    const mo = h.closest(".corp")?.classList.contains("mo");
    // (Bus runs without movement — e.g. Lenis re-measuring — keep the current state.)
    if (y !== lastY.current) {
      if (!mo) h.classList.toggle("hide", y > lastY.current + 2 && y > 400);
      if (y < lastY.current - 2) h.classList.remove("hide");
    }
    h.classList.toggle("sol", y > 30);
    // Over a dark area (the contact card).
    const dark = [document.querySelector(".ctc")].some((el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.height && r.top < 32 && r.bottom > 32;
    });
    h.classList.toggle("dkm", dark);
    lastY.current = y;
  });

  // Opening the menu always shows the header.
  useEffect(() => {
    if (menuOpen) hd.current?.classList.remove("hide");
  }, [menuOpen]);

  // Fixed widths for the chips and the contact button, so their hover labels do not reflow.
  useEffect(() => {
    const h = hd.current;
    if (!h) return;
    let alive = true;
    const fix = () => {
      if (!alive) return;
      h.querySelectorAll<HTMLElement>(":scope .hr>.cic, :scope .hr>.hq").forEach((b) => {
        b.style.width = "";
        b.style.width = Math.ceil(b.getBoundingClientRect().width) + "px";
      });
    };
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onResize = () => timers.push(setTimeout(fix, 100));
    document.fonts?.ready.then(fix);
    addEventListener("resize", onResize);
    timers.push(setTimeout(fix, 600));
    return () => {
      alive = false;
      removeEventListener("resize", onResize);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <header id="hd" ref={hd}>
      {" "}
      <div className="hl">
        <a href="#top" className="wm" data-goto="top">
          <span className="H">Milo Weiler</span> <span className="mono">{T.corporate}</span>
        </a>
        <span className="mono">
          {"BXL "}
          <b id="clk" style={{ fontWeight: "400" }}>
            --:--
          </b>
        </span>
      </div>{" "}
      <button
        className={sheetOpen ? "hct on" : "hct"}
        id="hct"
        aria-label={T.contactMilo}
        aria-expanded={sheetOpen}
        onClick={(e) => {
          e.stopPropagation();
          act.contactSheet();
        }}
      >
        {T.contact}
      </button>{" "}
      <button className="mb" id="mbtn" aria-label={T.openMenu} onClick={() => setMenu(!menuOpen)}>
        <span id="mlbl">
          {/* keyed: a fresh text node, so a running hover scramble cannot restore the old label */}
          <Fragment key={menuOpen ? "c" : "m"}>{menuOpen ? T.close : T.menu}</Fragment>
        </span>
        <i>
          <b />
          <b />
          <b />
          <b />
        </i>
      </button>{" "}
      <div className="hr">
        {" "}
        <Tools />{" "}
        <a className="cic" href={`tel:${ct.tel}`} data-c="Call" aria-label={`Call ${ct.disp}`}>
          <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4.5 3h3l1.5 4-2 1.3a9 9 0 0 0 4.7 4.7L13 11l4 1.5v3A1.5 1.5 0 0 1 15.5 17 13 13 0 0 1 3 4.5 1.5 1.5 0 0 1 4.5 3z" />
          </svg>
          <span className="mono">{ct.disp}</span>
        </a>
        <a className="cic" href={`mailto:${ct.mail}`} data-c="Write" aria-label={`E-mail ${ct.mail}`}>
          <svg className="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
            <path d="m3 5.5 7 5.5 7-5.5" />
          </svg>
          <span className="mono">{ct.mail}</span>
        </a>
        <button className="hq" id="hcd" aria-expanded="false" aria-controls="csh">
          {T.contact}
        </button>{" "}
      </div>{" "}
    </header>
  );
}
