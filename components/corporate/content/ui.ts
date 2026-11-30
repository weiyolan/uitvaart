/* Every small text of the corporate site (labels, buttons, hints, aria texts),
   per area of the page. EN = the design's copy, used when the Studio field is
   empty. The Studio fields are generated from these defaults (sanity/schemaTypes/
   corporate-texts.ts), so a new text here is editable without schema work.
   Rules:
   - string → one field; an array → one field per element (same order);
     a nested object → a box of fields.
   - Strings without letters ("(05)", "★★★★★") are fixed, not editable.
   - "{n}", "{p}", "{title}" … are placeholders (see `fill`).
   - Texts used in several places live once in `common`. */

export const UI_DEFAULTS = {
  common: {
    quote: "Build your quote",
    call: "Call",
    mail: "E-mail",
    whatsapp: "WhatsApp",
    close: "Close ×",
    reply: "Reach me directly · I reply within one working day",
  },
  preloader: { line: "Milo Weiler · Corporate & event photography", region: "Brussels · Antwerp · Europe", loading: "Loading the portfolio" },
  header: {
    contactMilo: "Contact Milo",
    contact: "Contact",
    openMenu: "Open menu",
    menu: "Menu",
    close: "Close",
    language: "Language",
    toLight: "Switch to light mode",
    toDark: "Switch to dark mode",
    corporate: "Corporate & Event",
  },
  hero: {
    tabs: [
      ["Discipline", "Corporate & event photography"],
      ["Based in", "Brussels & Antwerp"],
      ["Working across", "Belgium & Europe"],
      ["Selected clients", "Mastercard · VRT · Lidl"],
    ],
    call: "Plan a call ",
    note: "Call or e-mail · or prepare our call in about 2 minutes",
  },
  services: { num: "(01)", label: " Services, up close", quote: "Start a quote for this " },
  work: {
    hudFolders: "PLAYBACK // {n} FOLDERS",
    hudFilter: "FILTER: {l}",
    client: "Client",
    location: "Location",
    year: "Year",
    discipline: "Discipline",
    visit: "Visit project ",
    toAdd: "Images to add",
    frames: "{n} frames",
    viewCase: "View case",
  },
  caseView: {
    all: "← All projects",
    work: "Work",
    prev: "Prev",
    next: "Next",
    views: { drift: "Drift", stack: "Stack", sheet: "Sheet" },
    bar: { drift: "scroll and move your mouse", stack: "scroll to stack them", sheet: "contact sheet" },
    cols2: "2 columns",
    cols3: "3",
    hint: "Click any frame to view it large · ← → to browse",
    empty: "The images for this project are still to be added",
    more: "More projects",
    allShort: "All projects",
    left: "Scroll left",
    right: "Scroll right",
    top: "Top ↑",
    here: "You are here",
    open: "Open",
    view: "View",
    image: "{title}, image {n}",
    meta: { client: "Client", location: "Location", discipline: "Discipline", year: "Year", frames: "Frames", camera: "Camera" },
  },
  lightbox: { prev: "Previous", next: "Next" },
  approach: { step: "Step" },
  voices: {
    label: " Reviews",
    stars: "★★★★★",
    logo: "Client logo",
    photo: "Photo",
    verified: "✓ Verified client",
    tag: "5.0 · Event · Berlin",
    name: "Name Surname",
    role: "Role, Company",
  },
  about: {
    label: " About",
    place: "Antwerp · Brussels",
    based: "Based in",
    across: "Working across",
    languages: "Languages",
    also: "Also",
    alsoText: "Set photography and fine art at ",
    site: "miloweiler.com",
  },
  contact: {
    label: " Contact",
    cells: "Call, write or start the quote",
    region: "Antwerp · Brussels · Europe",
    replies: "Replies within one working day",
    ticketHead: "Your request · as you fill it in",
    ticketFoot: "The estimate prints with your ticket when you send it",
    quoteShort: "Quote",
  },
  sheet: {
    quoteSub: "About 2 minutes, so I come to our call prepared",
    wa: "Prefer WhatsApp? Send a message →",
    subject: "Event photography",
  },
  mobile: { swipe: "Swipe to start" },
  footer: {
    contact: "Contact",
    region: "Region",
    regionA: "Brussels · Antwerp",
    regionB: "Belgium · Europe",
    company: "Company",
    elsewhere: "Elsewhere",
    private: "Private photography",
    entry: "All websites",
    instagram: "Instagram",
    tagline: "Corporate & event photographer in Brussels",
    legal: "Privacy · Terms",
  },
};

/* Texts of the quote teaser block and the quote builder (Studio: Offerte-instellingen). */
export const QUOTE_UI_DEFAULTS = {
  teaser: {
    label: "(05)",
    labelText: " Your quote, made to measure",
    lead: "These are the details I need to prepare an accurate quote, and the more you fill in, the more precise it will be. You can already pick your preferences below, and they carry over to the full quote builder when you open it.",
    eventKicker: "Your event",
    eventTitle: ["What kind of ", "event is it?"],
    typeKicker: "[+] Type",
    scaleKicker: "Scale",
    scaleTitle: ["Guests and ", "budget"],
    guests: "Expected guests",
    budget: "Budget you’d like to stay within",
    sh: {
      type: ["01", "Your event", "What kind of event is it?"],
      gst: ["02", "Guests", "Roughly how many?"],
      bud: ["03", "Budget", "Excl. VAT"],
    },
    prefs: "Your preferences",
    ofSix: "of 6 answered",
    prefsText: "The more you fill in, the more accurate my quote will be. Everything you pick here is already filled in when you open the full builder.",
    prefRows: ["Event", "Guests", "Budget", "Coverage", "Turnaround", "Usage"],
    openFull: "Open the full quote builder",
    tabsAria: "Quote categories",
    colIncluded: "Always included",
    colAdd: "Add what you need · it carries over to the builder",
    next: "Next · ",
    backTo: "Back to ",
    alwaysIncluded: "Always included",
    ready: "Ready when you are",
    fullBuilder: "Full quote builder",
    nothingPicked: "Nothing picked yet",
    picked: "{n} of 6 picked · they carry over",
    minutes: "About 2 minutes · nothing is binding",
    tray: {
      hd: "MILO WEILER",
      sub: "YOUR QUOTE · SAVED DRAFT",
      incl: "ALWAYS INCLUDED",
      inclRows: ["FULL PHOTO COVERAGE", "DELIVERY IN 1 WEEK", "STANDARD LICENCE"],
      inclVal: "INCL.",
      choices: "YOUR CHOICES",
      empty: ["CLICK AN OPTION ON THE LEFT", "TO SAVE IT HERE"],
      foot: ["EVENT DETAILS AND ESTIMATE", "FOLLOW IN THE QUOTE BUILDER"],
      cont: "Continue in the quote builder",
      open: "Open the quote builder",
      saved: "Saved on this device · ",
      clear: "Clear",
      nothing: "Nothing saved yet",
    },
  },
  builder: {
    wm: "Milo Weiler",
    wmSub: "Quote builder",
    startOver: "Start over",
    armed: "Click again to clear everything",
    steps: ["01 You & the event", "02 Scope", "03 Turnaround", "04 Usage & notes"],
    s1: { h: ["About you and ", "the event"], p: "Rough answers are fine. I'll ask about anything that's still open." },
    s2: { h: ["What should ", "I capture?"], p: "Choose the medium, then the deliverables you're looking for." },
    s3: { h: ["How fast do you ", "need them?"], p: "First the same-evening highlights, then when the full gallery arrives." },
    s4: {
      h: ["Where will the images ", "be used?"],
      p: "Choose the description that matches how you’ll use the images. The licence follows from your answer, and you can still upgrade after delivery.",
    },
    grp: { general: " General details", budget: " Budget", event: " The event", notes: "Notes" },
    optional: "Optional",
    f: {
      pname: ["Your name", "I'd like to know who I'm writing to."],
      role: ["Your role ", "Event manager"],
      company: ["Company", "Add your company or agency."],
      email: ["E-mail", "Add a valid e-mail address."],
      phone: "Phone ",
      event: ["Event name ", "Client Summit 2027"],
      date: ["Date ", "DD/MM/YYYY · an estimate is fine", "DD/MM/YYYY"],
      loc: ["City or venue", "Square, Brussels", "Where does it take place?"],
      agency: "I'm booking on behalf of a client",
      abroad: ["The event is outside Belgium", "travel day added"],
      budget: ["Budget you'd like to stay within ", "Excl. VAT"],
      type: ["Type of event", "Choose the option that fits best."],
      days: ["Days", "Fewer days", "More days"],
      hours: ["Coverage per day", "Coverage per day"],
      guests: "Expected guests ",
      medium: "Medium",
      extras: ["What are you looking for? ", "Deliverables · click an option or the i to see what it includes"],
      scope: ["Extra scope ", "Add-ons outside the documentary coverage · priced in your final quotation"],
      rush: ["Hero rushes ", "Same evening · 30 images per package, per day"],
      speed: "Full gallery",
      use: ["Use ", "Licence · a percentage of the production subtotal"],
      useSlide: ["Use ", "Slide to the licence you need · a percentage of the production subtotal"],
      credit: "Photo credit",
      creditSlide: ["Photo credit ", "Slide right to publish without credit · the surcharge follows your licence"],
      why: [
        "Why can’t I choose the percentage?",
        "The surcharge for publishing without credit depends on how widely you use the photos. The wider they reach without my name, the higher the percentage, so the licence you chose sets it for you.",
      ],
      hint: "By default, every published image carries a small credit, “© Milo Weiler”, for example in the caption or in the corner of a post.",
      noCredit: "No credit",
      notes: ["Anything else? ", "Schedule, must-have shots, brand guidelines…"],
    },
    example: "Example from a past event",
    exampleTodo: "Example to add",
    kn: "Good to know",
    wt: {
      aria: "Attribution waiver tiers",
      h: "Attribution waiver · set automatically by your licence",
      p: "Also a percentage of the production subtotal. The waiver removes the credit, not my copyright, and it doesn’t carry over automatically if you upgrade the licence later.",
    },
    done: { k: "Request sent", h: ["Your order is being ", "processed", "."], lead: "I’ve received your request and I’m now preparing your quote based on the choices you made.", there: "there" },
    back: "← Back",
    cont: "Continue ",
    send: "Send to Milo ",
    ticket: "Your ticket",
    fill: "Fill in step 1",
    rnote: "Your ticket updates as you fill in the steps",
    added: "Added to your ticket: ",
    cleared: "Quote builder · everything is cleared",
    withCredit: { v: "With credit", k: "© Milo Weiler · no extra cost" },
    without: { v: "Without credit", k: "+{p}% with the {n} licence" },
    selected: "Selected",
    notSelected: "Not selected",
  },
  ticket: {
    hd: "MILO WEILER",
    dim: ["CORPORATE & EVENT PHOTOGRAPHY", "ANTWERP · BRUSSELS · EUROPE"],
    req: "QUOTE REQ.",
    key: ["INCLUDED", "YOUR CHOICE", "NOT CHOSEN"],
    rush: "30 IMAGES · SAME EVENING · €{p}/DAY",
    verdict: { ok: "✓ WITHIN REACH", mid: "≈ CLOSE", far: "→ LET’S TALK SCOPE" },
  },
};

/** Same shape as the defaults, every leaf a string. */
type Texts<T> = T extends string ? string : T extends readonly unknown[] ? { [K in keyof T]: Texts<T[K]> } : { [K in keyof T]: Texts<T[K]> };
export type UiTexts = Texts<typeof UI_DEFAULTS>;
export type QuoteUiTexts = Texts<typeof QUOTE_UI_DEFAULTS>;

/** "{n} frames" + { n: 3 } → "3 frames". */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** A text that can be edited: it has at least one letter. */
export const editable = (s: string) => /\p{L}/u.test(s);

/** Studio field name of array element i ("p1", "p2" …): field names may not start with a digit. */
export const itemField = (i: number) => `p${i + 1}`;

type Intl = { language?: string | null; _key?: string; value?: string | null }[];

function locOf(f: unknown, lang: string): string {
  if (!Array.isArray(f)) return "";
  const a = f as Intl;
  const of = (l: string) => a.find((e) => (e.language ?? e._key) === l)?.value?.trim() || "";
  return of(lang) || of("en");
}

/** Defaults overlaid with the Studio values (in `lang`, else EN, else the default). */
export function textsFrom<T>(defaults: T, raw: unknown, lang: string): Texts<T> {
  const walk = (d: unknown, r: unknown): unknown => {
    if (typeof d === "string") {
      const v = editable(d) ? locOf(r, lang) : "";
      // Keep the default's outer spaces: the layout leans on them ("Plan a call " + arrow).
      return v ? d.match(/^\s*/)![0] + v + d.match(/\s*$/)![0] : d;
    }
    const src = (r && typeof r === "object" && !Array.isArray(r) ? r : {}) as Record<string, unknown>;
    if (Array.isArray(d)) return d.map((v, i) => walk(v, src[itemField(i)]));
    if (d && typeof d === "object") return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, walk(v, src[k])]));
    return d;
  };
  return walk(defaults, raw) as Texts<T>;
}
