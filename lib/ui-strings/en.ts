/* Fixed interface labels (buttons, menu/nav, aria, form chrome) in English.
   EN is the source of the types: nl.ts and fr.ts must have the same keys
   (checked by lib/ui-strings/ui-strings.test.ts). Marketing copy stays in the Studio.
   Values were exported from Sanity on 2026-12-04 (siteSettings, service-portret). */
import { CORPORATE_QUOTE_UI, CORPORATE_UI } from "./corporate.en";

export const en = {
  /** Private site: homepage side menu + footer links. */
  nav: { filosofie: "Philosophy", uitvaart: "Funerary", portret: "Portrait", huwelijk: "Weddings", werk: "Work", contact: "Contact" },
  /** Homepage side menu (the rest is in `nav`). */
  rail: { work: "Work", services: "Services", process: "Process" },
  home: { serviceCta: "Explore this service" },
  /** Light/dark toggle (tooltip + screen readers). */
  themeLabel: "Light / dark",
  service: {
    back: "All services",
    why: "Why",
    how: "Approach",
    piece: "The piece",
    packages: "Formulas",
    faq: "Questions",
    popular: "Most chosen",
    ask: "Enquire",
    cross: "Other services",
  },
  footer: { navTitle: "Page", contactTitle: "Contact", legalTitle: "Administrative", vat: "VAT" },
  /** Request form on the service pages. */
  form: {
    backLabel: "Previous",
    nextLabel: "Next",
    progressLabel: "Question {current} of {total}",
    requiredError: "Please fill in this field.",
    emailError: "This email address doesn't seem right. Could you check it?",
    reviewLabel: "Review your request",
    reviewTitle: "Is everything correct?",
    submitLabel: "Send",
    submittingLabel: "Sending…",
    consentLabel: "I agree that Milo may use my details to contact me about this request.",
    errorBody: "Something went wrong while sending. Please try again, or call or email me directly.",
  },
  /** Corporate site (EN only today: NL/FR fall back to these). */
  corporate: {
    menu: {
      services: "Services",
      clients: "Clients",
      work: "Work",
      approach: "Let’s talk",
      quote: "Your quote",
      voices: "Testimonials",
      about: "About",
      faq: "FAQ",
      contact: "Contact",
    },
    ui: CORPORATE_UI,
    quote: CORPORATE_QUOTE_UI,
  },
};

/** Same shape as `en`, every leaf a string. */
type Strings<T> = T extends string ? string : { [K in keyof T]: Strings<T[K]> };
export type UiStrings = Strings<typeof en>;
/** NL/FR: everything except the corporate block, which falls back to EN. */
export type LocaleStrings = Omit<UiStrings, "corporate"> & { corporate?: Partial<UiStrings["corporate"]> };
