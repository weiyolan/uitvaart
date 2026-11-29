"use client";
/* footer.wrap — link columns, the giant wordmark (#fw: fitted to the width, its
   i-dots cut out via --cut, revealed on scroll) and the legal line with the tools. */
import { Fragment, useEffect, useRef } from "react";
import { useCorp } from "../state/CorpProvider";
import { Tools } from "./Header";

const T = {
  contact: "Contact",
  region: "Region",
  regionA: "Brussels · Antwerp",
  regionB: "Belgium · Europe",
  company: "Company",
  name: "Milo Weiler",
  vat: "VAT BE 0791 549 197",
  elsewhere: "Elsewhere",
  private: "Private photography",
  entry: "All websites",
  instagram: "Instagram",
  copy: "© 2026 Milo Weiler",
  address: "Hof Savelkoul 40, 2640 Mortsel",
  tagline: "Corporate & event photographer in Brussels",
  legal: "Privacy · Terms",
};

const WORDMARK = "Milo Weiler";

/** The wordmark with every "i" in its own span (the dot is masked off in CSS). */
function Wordmark() {
  const parts = WORDMARK.split("i");
  return (
    <span>
      {parts.map((p, k) => (
        <Fragment key={k}>
          {p}
          {k < parts.length - 1 && (
            <span className="fwi" data-c="i">
              i
            </span>
          )}
        </Fragment>
      ))}
    </span>
  );
}

function useWordmark(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const f = ref.current;
    const sp = f?.querySelector<HTMLElement>(":scope > span");
    if (!f || !sp) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let alive = true;
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));

    // Fit the wordmark to the footer width.
    const fit = () => {
      if (!alive) return;
      f.style.fontSize = "";
      const w = f.clientWidth,
        sw = sp.scrollWidth;
      if (!w || !sw) return;
      f.style.fontSize = (((parseFloat(getComputedStyle(f).fontSize) * w) / sw) * 0.985).toFixed(1) + "px";
    };

    // Measure where the i's dot ends (canvas scan) and set --cut on each .fwi.
    const cv = document.createElement("canvas");
    const cx = cv.getContext("2d", { willReadFrequently: true });
    const dots = () => {
      if (!alive || !cx) return;
      const cs = getComputedStyle(sp),
        fs = parseFloat(cs.fontSize);
      if (!fs) return;
      const W = Math.ceil(fs * 0.8),
        H = Math.ceil(fs * 1.6),
        base = Math.round(fs * 1.2);
      cv.width = W;
      cv.height = H;
      cx.clearRect(0, 0, W, H);
      cx.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      cx.textBaseline = "alphabetic";
      cx.fillStyle = "#000";
      cx.fillText("i", fs * 0.15, base);
      const d = cx.getImageData(0, 0, W, H).data;
      const ink = (y: number) => {
        for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 60) return true;
        return false;
      };
      // dot top → dot bottom (g0) → stem top (g1)
      let y = 0;
      while (y < base && !ink(y)) y++;
      const top = y;
      while (y < base && ink(y)) y++;
      const g0 = y;
      while (y < base && !ink(y)) y++;
      const g1 = y;
      if (g0 <= top || g1 <= g0 || g1 >= base) return;
      const gap = (g0 + g1) / 2 - base;
      const mt = cx.measureText("i"),
        A = mt.fontBoundingBoxAscent,
        D = mt.fontBoundingBoxDescent;
      sp.querySelectorAll<HTMLElement>(".fwi").forEach((e) => {
        const lh = parseFloat(getComputedStyle(e).lineHeight) || A + D;
        const bl = (lh - (A + D)) / 2 + A;
        e.style.setProperty("--cut", (bl + gap).toFixed(1) + "px");
      });
      f.classList.add("fwd");
    };
    const goDots = () => later(dots, 120);
    const onResize = () => {
      later(fit, 80);
      goDots();
    };
    // Re-measure the dots after every font-size change.
    const mo = new MutationObserver(goDots);
    mo.observe(f, { attributes: true, attributeFilter: ["style"] });
    addEventListener("resize", onResize);
    addEventListener("load", fit);
    addEventListener("load", goDots);
    document.fonts?.ready.then(() => {
      fit();
      goDots();
    });
    later(fit, 700);
    later(dots, 900);
    later(dots, 2400);

    // Reveal.
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            f.classList.add("in");
            io.disconnect();
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(f);

    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      mo.disconnect();
      io.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("load", fit);
      removeEventListener("load", goDots);
    };
  }, [ref]);
}

export function Footer() {
  const { content } = useCorp();
  const ct = content.contact;
  const fw = useRef<HTMLDivElement>(null);
  useWordmark(fw);
  return (
    <footer className="wrap">
      {" "}
      <div className="fg">
        {" "}
        <div>
          <span className="mono">{T.contact}</span>
          <a className="ul" href={`tel:${ct.tel}`}>
            {ct.disp}
          </a>
          <a className="ul" href={`mailto:${ct.mail}`}>
            {ct.mail}
          </a>
        </div>{" "}
        <div>
          <span className="mono">{T.region}</span>
          <span>{T.regionA}</span>
          <span>{T.regionB}</span>
        </div>{" "}
        <div>
          <span className="mono">{T.company}</span>
          <span>{T.name}</span>
          <span>{T.vat}</span>
        </div>{" "}
        <div>
          <span className="mono">{T.elsewhere}</span>
          <a className="ul" href={content.links.private}>
            {T.private}
          </a>
          <a className="ul" href={content.links.entry}>
            {T.entry}
          </a>
          <a className="ul" href="https://instagram.com/miloweiler" target="_blank" rel="noopener">
            {T.instagram}
          </a>
        </div>{" "}
      </div>{" "}
      <div className="fw" id="fw" ref={fw}>
        <Wordmark />
      </div>{" "}
      <div className="flg mono">
        <span>{T.copy}</span>
        <span className="fad">{T.address}</span>
        <span>{T.tagline}</span>
        <Tools />
        <span>{T.legal}</span>
      </div>{" "}
    </footer>
  );
}
