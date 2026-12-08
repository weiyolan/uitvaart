"use client";
/* Milo's contact details on the artist home (Studio → Op elke pagina → Bedrijfsgegevens via contactInfo;
   empty fields are left out). From sm up they run along the borders of the screen like a passe-partout
   caption: e-mail and phone up the right edge, Instagram up the left edge, the location along the top.
   Hovering any of them floats Milo's portrait (Studio → Corporate → Over mij → Portret) under the
   cursor, like the project covers elsewhere. Phones: one centred row above the bar (`compact`). */
import { useState } from "react";
import { useAppContext } from "../context/ArtistApp";
import { contactInfo } from "@/lib/business";
import PortraitPeek, { type PortraitImage } from "./PortraitPeek";

export type { PortraitImage };

const LINK =
  "pointer-events-auto group/l flex items-center gap-3 text-foreground/65 hover:text-foreground focus-visible:text-foreground focus:outline-hidden transition-colors duration-300 [text-shadow:0_1px_10px_rgb(0_0_0/0.8)]";
const TAG = "text-foreground/35 group-hover/l:text-foreground/60 transition-colors duration-300";
// The rule between two entries stretches while one of them is hovered.
const Rule = ({ on }: { on: boolean }) => (
  // (Inside the vertical writing mode, inline-size runs down the screen.)
  <span aria-hidden className="block bg-foreground/30 transition-[inline-size] duration-500 ease-[cubic-bezier(.22,1,.36,1)]" style={{ blockSize: 1, inlineSize: on ? 72 : 40 }} />
);

export default function HomeContact({ compact = false, portrait = null }: { compact?: boolean; portrait?: PortraitImage | null }) {
  const { t, businessInfo } = useAppContext();
  const [hover, setHover] = useState(false);
  const c = contactInfo(businessInfo.business);
  const ext = { target: "_blank", rel: "noopener noreferrer" };
  const on = { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false), onFocus: () => setHover(true), onBlur: () => setHover(false) };

  if (compact) {
    const links = [
      c.mail && { key: "mail", text: t.contactMail, href: `mailto:${c.mail}` },
      c.instagram && { key: "ig", text: c.instagram.handle, href: c.instagram.url, ext: true },
      c.tel && { key: "tel", text: t.contactCall, href: `tel:${c.tel}` },
    ].filter(Boolean) as { key: string; text: string; href: string; ext?: boolean }[];
    return (
      <nav aria-label={t.contact} data-home-contact="" className="flex justify-center gap-5 font-mono text-xs text-foreground/70">
        {links.map((l) => (
          <a key={l.key} href={l.href} className="pointer-events-auto hover:text-foreground" {...(l.ext ? ext : {})}>
            {l.text}
          </a>
        ))}
      </nav>
    );
  }

  const vertical = { writingMode: "vertical-rl" as const };
  return (
    <nav aria-label={t.contact} data-home-contact="" className="hidden sm:block font-mono text-[11px] md:text-xs tracking-[0.14em] whitespace-nowrap">
      {/* Top edge: where Milo works. */}
      <span data-transition="contact-edge" className="fixed z-40 top-6 md:top-8 left-1/2 -translate-x-1/2 uppercase tracking-[0.28em] text-foreground/40 pointer-events-none [text-shadow:0_1px_10px_rgb(0_0_0/0.8)]">
        {t.homeLocation}
      </span>

      {/* Right edge, read top to bottom: e-mail — phone. */}
      {c.mail || c.tel ? (
        <div data-transition="contact-edge" className="fixed z-40 right-3 md:right-5 top-1/2 -translate-y-1/2 flex items-center gap-4 pointer-events-none" style={vertical}>
          {c.mail ? (
            <a href={`mailto:${c.mail}`} className={LINK} {...on}>
              <span className={TAG}>MAIL</span>
              {c.mail}
            </a>
          ) : null}
          {c.mail && c.tel ? <Rule on={hover} /> : null}
          {c.tel ? (
            <a href={`tel:${c.tel}`} className={LINK} {...on}>
              <span className={TAG}>TEL</span>
              {c.telDisplay}
            </a>
          ) : null}
        </div>
      ) : null}

      {/* Left edge, read bottom to top (like a book spine): Instagram. */}
      {c.instagram ? (
        <div data-transition="contact-edge" className="fixed z-40 left-3 md:left-5 bottom-24 md:bottom-28 flex items-center gap-4 rotate-180 pointer-events-none" style={vertical}>
          <a href={c.instagram.url} className={LINK} {...ext} {...on}>
            <span className={TAG}>IG</span>
            {c.instagram.handle}
          </a>
          <Rule on={hover} />
        </div>
      ) : null}

      {portrait ? <PortraitPeek image={portrait} active={hover} label={c.name} /> : null}
    </nav>
  );
}
