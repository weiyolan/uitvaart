/* The design’s own copy (EN) — used when a field is empty in Sanity. */
import type { CorporateContent } from "./types";

export const PAGE_DEFAULTS: Pick<CorporateContent, "hero" | "headings" | "about" | "contactLead"> = {
  "hero": {
    "lines": [
      "Corporate & event",
      "photographer",
      "in Brussels"
    ],
    "lead": "I photograph conferences, summits, brand activations and the people behind them, for companies and the agencies they work with. You get highlights the same evening and a complete gallery as early as the next day.",
    "img": "corp-i-47",
    "alt": "Keynote at Mastercard's Personalization Pioneers summit in Berlin",
    "caption": [
      "Mastercard · Personalization Pioneers",
      "Berlin"
    ]
  },
  "headings": {
    "services": [
      "The ",
      "four",
      " services"
    ],
    "clients": [
      "",
      "Trusted by",
      " brands, broadcasters & agencies"
    ],
    "work": [
      "Selected ",
      "projects",
      ""
    ],
    "quote": [
      "Build your ",
      "quote",
      ""
    ],
    "voices": [
      "Client ",
      "testimonials",
      ""
    ],
    "about": [
      "The photographer ",
      "behind",
      " the gallery"
    ],
    "faq": [
      "Good to ",
      "know",
      ""
    ],
    "contact": [
      "Tell me about ",
      "your event",
      ""
    ]
  },
  "about": {
    "p1": "I'm Milo Weiler, and I've been working as a photographer for almost ten years. Alongside corporate and event work, I spend a lot of time on film sets as a set photographer. That work taught me to move fast and quietly, and to stay out of the way while still catching the moment that matters.",
    "p2": "Today I photograph summits, conferences and brand events for clients such as Mastercard and VRT, from Brussels and Antwerp to Amsterdam, London, Barcelona and Berlin. I handle the whole process myself, from the first call to the final gallery.",
    "based": "Antwerp and Brussels",
    "across": "Belgium and Europe",
    "languages": "English, Dutch, French",
    "img": "corp-i-milo",
    "alt": "Portrait of Milo Weiler"
  },
  "contactLead": "Call or e-mail me. Your request lands with me directly, not with a sales team, and I reply within one working day. If you’d like a tailored quote quickly, start with the quote builder, because the more details you give me there, the faster and more accurately I can prepare it."
};
