/* Menu overlay content. Owned by sections/Menu. Defaults = the design's copy (EN). */
import type { ImgId } from "./types";

export type MenuItem = {
  /** Section id it scrolls to. */
  id: "services" | "clients" | "work" | "approach" | "quote" | "voices" | "about" | "faq" | "contact";
  label: string;
  blurb: string;
  img: ImgId;
};
export type MenuContent = { items: MenuItem[] };

export const MENU_DEFAULTS: MenuContent = {
  items: [
    { id: "services", label: "Services", blurb: "Event photography, brand and campaign work, corporate headshots and video.", img: "corp-i-47" },
    { id: "clients", label: "Clients", blurb: "Trusted by brands, broadcasters and agencies.", img: "corp-i-30" },
    { id: "work", label: "Work", blurb: "Selected projects from Belgium and across Europe.", img: "" },
    { id: "approach", label: "Let’s talk", blurb: "Five steps, starting with a conversation by phone or e-mail.", img: "corp-i-41" },
    { id: "quote", label: "Your quote", blurb: "What is always included, what you can add, and the quote builder.", img: "corp-i-28" },
    { id: "voices", label: "Testimonials", blurb: "What clients say after working together.", img: "corp-i-22" },
    { id: "about", label: "About", blurb: "The photographer behind the gallery.", img: "corp-i-20" },
    { id: "faq", label: "FAQ", blurb: "Booking, the day itself, delivery, licensing and travel.", img: "corp-i-15" },
    { id: "contact", label: "Contact", blurb: "Call, e-mail or send a message. I reply within one working day.", img: "corp-i-9" },
  ],
};
