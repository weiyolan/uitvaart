"use client";
/* The artist chapter's only contact point (it has no footer): a quiet "Contact"
   button in the navigation that opens a museum-label-like card with Milo's
   details. Everything comes from Studio → Op elke pagina → Bedrijfsgegevens
   (+ the labels of Op elke pagina → Contact) through lib/business.ts.
   A modal <dialog>: focus stays inside, Esc / a click beside it closes it and
   focus returns to the button. Portalled to .artist (the nav fades with
   visibility on scroll, which would hide a child dialog too). */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import { useAppContext } from "../context/ArtistApp";
import { contactInfo, vatLine } from "@/lib/business";
import LangSwitch from "./LangSwitch";

/** `icon`: the phone variant — a contact-card glyph instead of the CONTACT pill.
    The language switch lives at the bottom of the card (the nav has none). */
export default function Contact({ className = "", icon = false }: { className?: string; icon?: boolean }) {
  const { t, locale, businessInfo } = useAppContext();
  const lenis = useLenis();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const c = contactInfo(businessInfo.business);
  const L = businessInfo.labels;
  const vat = vatLine(c, locale);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the portal target exists only after mount
  useEffect(() => setHost(document.querySelector<HTMLElement>(".artist")), []);

  // Page scroll is frozen while the card is open.
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [open, lenis]);

  const show = () => {
    dialog.current?.showModal();
    setOpen(true);
  };
  const hide = () => dialog.current?.close();

  type Row = { k: string; v: string; href: string; ext?: boolean };
  const rows = [
    c.tel && { k: L?.phone || t.contactCall, v: c.telDisplay, href: `tel:${c.tel}` },
    c.mail && { k: L?.email || t.contactMail, v: c.mail, href: `mailto:${c.mail}` },
    c.wa && { k: "WhatsApp", v: t.contactWhatsapp, href: `https://wa.me/${c.wa}`, ext: true },
    c.instagram && { k: L?.instagram || "Instagram", v: c.instagram.handle, href: c.instagram.url, ext: true },
  ].filter(Boolean) as Row[];

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={icon ? t.contact : undefined}
        title={icon ? t.contact : undefined}
        className={
          icon
            ? `grid place-items-center w-11 h-11 text-foreground focus:outline-hidden focus-visible:ring-1 focus-visible:ring-foreground rounded-full ${className}`
            : `font-mono text-xs md:text-sm uppercase tracking-[0.18em] text-foreground border border-foreground/40 rounded-full px-3 py-1 transition-colors duration-200 hover:border-foreground focus:outline-hidden focus-visible:border-foreground ${className}`
        }
      >
        {icon ? <ContactCardIcon /> : t.contact}
      </button>
      {host &&
        createPortal(
          <dialog
            ref={dialog}
            aria-labelledby="aw-contact-name"
            onClose={() => {
              setOpen(false);
              button.current?.focus();
            }}
            // A click on the backdrop (= on the <dialog> itself, outside the card) closes it.
            onClick={(e) => e.target === e.currentTarget && hide()}
            className="aw-contact force-dark"
          >
            <div className="aw-contact-card text-foreground">
              <div className="flex items-start justify-between gap-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-foreground/55">{t.contact}</p>
                <button type="button" onClick={hide} aria-label={t.contactClose} className="-mt-1 -mr-1 p-1 text-foreground/60 hover:text-foreground focus:outline-hidden focus-visible:text-foreground">
                  <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                    <path d="M3 3l10 10M13 3L3 13" />
                  </svg>
                </button>
              </div>

              <h2 id="aw-contact-name" className="mt-6 font-serif font-black text-3xl leading-none tracking-tight">
                {c.name}
              </h2>
              {businessInfo.business?.jobTitle && <p className="mt-2 font-sans text-sm text-foreground/65">{businessInfo.business.jobTitle}</p>}

              <ul className="mt-8 border-t border-foreground/15">
                {rows.map((r) => (
                  <li key={r.href} className="border-b border-foreground/15">
                    <a
                      href={r.href}
                      {...(r.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="group flex items-baseline justify-between gap-4 py-4 focus:outline-hidden"
                    >
                      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/55">{r.k}</span>
                      <span className="font-sans text-base text-right break-all decoration-foreground/40 underline-offset-4 group-hover:underline group-focus-visible:underline">
                        {r.v}
                        <span aria-hidden="true" className="ml-2 inline-block transition-transform duration-200 group-hover:translate-x-0.5">
                          →
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>

              {(c.address || vat) && (
                <p className="mt-6 font-mono text-[11px] leading-relaxed tracking-[0.06em] text-foreground/50">
                  {c.address && <span className="block">{c.address}</span>}
                  {vat && <span className="block">{vat}</span>}
                </p>
              )}
              <div className="mt-6 pt-4 border-t border-foreground/15">
                <LangSwitch className="justify-end text-[11px]" />
              </div>
            </div>
          </dialog>,
          host,
        )}
    </>
  );
}

/* Contact-book card: a person on a card with two text lines. */
function ContactCardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <rect x="2.75" y="4.75" width="18.5" height="14.5" rx="2" />
      <circle cx="8.5" cy="10.5" r="2.25" />
      <path d="M5.25 16.25c.6-1.7 1.8-2.6 3.25-2.6s2.65.9 3.25 2.6" />
      <path d="M14.5 10h4M14.5 13.5h3" />
    </svg>
  );
}
