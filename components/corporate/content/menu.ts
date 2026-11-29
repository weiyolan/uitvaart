/* Menu overlay content. Owned by sections/Menu. Defaults = the design's copy (EN). */
import type { ImgId } from "./types";

export type MenuItem = {
  /** Section id it scrolls to. */
  id: "services" | "clients" | "work" | "approach" | "quote" | "voices" | "about" | "faq" | "contact";
  label: string;
  blurb: string;
  img: ImgId;
  /** Sub-links under the blurb. Omitted for services and FAQ: those list the
      services / FAQ groups. `{phone}` and `{mail}` are replaced by the contact details. */
  links?: MenuLink[];
};
/** act: "go:<section>" | "flt:<work filter>" | "q:" (quote builder) | "tel" | "mail" | "wa" */
export type MenuLink = { label: string; act: string };
export type MenuContent = { items: MenuItem[] };

export const MENU_DEFAULTS: MenuContent = {
  items: [
    {
      id: "services",
      label: "Services",
      blurb: "Event photography, brand and campaign work, corporate headshots and video.",
      img: "corp-i-47",
    },
    {
      id: "clients",
      label: "Clients",
      blurb: "Trusted by brands, broadcasters and agencies.",
      img: "corp-i-30",
      links: [{ label: "See the clients", act: "go:clients" }],
    },
    {
      id: "work",
      label: "Work",
      blurb: "Selected projects from Belgium and across Europe.",
      img: "",
      links: [
        { label: "All projects", act: "flt:all" },
        { label: "Events", act: "flt:ev" },
        { label: "Brand", act: "flt:br" },
        { label: "Portraits", act: "flt:po" },
      ],
    },
    {
      id: "approach",
      label: "Let’s talk",
      blurb: "Five steps, starting with a conversation by phone or e-mail.",
      img: "corp-i-41",
      links: [
        { label: "Call {phone}", act: "tel" },
        { label: "E-mail Milo", act: "mail" },
        { label: "The five steps", act: "go:approach" },
      ],
    },
    {
      id: "quote",
      label: "Your quote",
      blurb: "What is always included, what you can add, and the quote builder.",
      img: "corp-i-28",
      links: [
        { label: "Open the quote builder", act: "q:" },
        { label: "What is always included", act: "go:quote" },
      ],
    },
    {
      id: "voices",
      label: "Testimonials",
      blurb: "What clients say after working together.",
      img: "corp-i-22",
      links: [{ label: "Read the testimonials", act: "go:voices" }],
    },
    {
      id: "about",
      label: "About",
      blurb: "The photographer behind the gallery.",
      img: "corp-i-20",
      links: [{ label: "Read about Milo", act: "go:about" }],
    },
    {
      id: "faq",
      label: "FAQ",
      blurb: "Booking, the day itself, delivery, licensing and travel.",
      img: "corp-i-15",
    },
    {
      id: "contact",
      label: "Contact",
      blurb: "Call, e-mail or send a message. I reply within one working day.",
      img: "corp-i-9",
      links: [
        { label: "{phone}", act: "tel" },
        { label: "{mail}", act: "mail" },
        { label: "WhatsApp", act: "wa" },
      ],
    },
  ],
};
