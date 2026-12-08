"use client";
/* Milo's contact details right on the artist home, in the bottom bar: e-mail, Instagram and phone as quiet
   mono links (from Studio → Op elke pagina → Bedrijfsgegevens via contactInfo; empty fields are left out).
   Desktop: the location above the links. Phone: one centred row above the bar (`compact`). */
import { useAppContext } from "../context/ArtistApp";
import { contactInfo } from "@/lib/business";

export default function HomeContact({ compact = false }: { compact?: boolean }) {
  const { t, businessInfo } = useAppContext();
  const c = contactInfo(businessInfo.business);
  const links = [
    c.mail && { key: "mail", text: c.mail, short: t.contactMail, href: `mailto:${c.mail}` },
    c.instagram && { key: "ig", text: c.instagram.handle, short: "Instagram", href: c.instagram.url, ext: true },
    c.tel && { key: "tel", text: c.telDisplay, short: t.contactCall, href: `tel:${c.tel}` },
  ].filter(Boolean) as { key: string; text: string; short: string; href: string; ext?: boolean }[];

  const link = "pointer-events-auto underline-offset-4 decoration-foreground/40 hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline focus:outline-hidden transition-colors duration-200";

  if (compact)
    return (
      <nav aria-label={t.contact} data-home-contact="" className="flex justify-center gap-5 font-mono text-xs text-foreground/70">
        {links.map((l) => (
          <a key={l.key} href={l.href} className={link} {...(l.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {l.key === "ig" ? l.text : l.short}
          </a>
        ))}
      </nav>
    );

  return (
    <div data-home-contact="" className="flex flex-col items-end gap-1 font-mono text-xs md:text-sm whitespace-nowrap shrink-0">
      <span className="text-foreground/45">{t.homeLocation}</span>
      <nav aria-label={t.contact} className="flex gap-4 text-foreground/75">
        {links.map((l) => (
          <a key={l.key} href={l.href} className={`${link} ${l.key === "tel" ? "hidden lg:inline" : ""}`} {...(l.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {l.text}
          </a>
        ))}
      </nav>
    </div>
  );
}
