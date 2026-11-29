/* Quote builder settings (options, labels, prices). Owned by overlays/QuoteBuilder
   + sections/QuoteTeaser. Every option has a stable `key` (pricing, presets and
   state use it) separate from the texts it shows; `value` is the answer text that
   is shown on the live ticket and sent with the request (the design's form value).
   Pricing logic: ../quote/pricing.ts. Defaults = the design's copy (EN). */
import type { ImgId } from "./types";

/** Quote-teaser option that can be saved on this device and carried into the builder. */
export type PresetKey = "rushA" | "rushB" | "next" | "express" | "ext" | "full" | "waiver" | "portraits" | "linkedin" | "film" | "video";
/** Builder field a preset sets. */
export type PresetField = "rush" | "speed" | "lic" | "credit" | "extras" | "medium";
export type TeaserGroupKey = "cov" | "tur" | "use";

export type Preset = {
  field: PresetField;
  /** Option key within that field (an extras option that does not exist in the builder is kept only on the teaser). */
  option: string;
  /** Name on the live ticket, the saved tray and the call message. */
  name: string;
  /** Price tag on the saved tray. */
  tag: string;
};

export type TeaserCard = { pre: PresetKey; kicker: string; title: string; text: string; chip: string };
export type TeaserGroup = {
  key: TeaserGroupKey;
  /** Tab label (Coverage / Turnaround / Usage). */
  tab: string;
  kicker: string;
  title: [string, string];
  /** Short question (compact variant). */
  question: string;
  included: { kicker: string; title: string; text: string; chip: string };
  cards: TeaserCard[];
};

export type EventType = { key: string; value: string };

/** One answer in a choice group of the builder. */
export type ChoiceOption = {
  key: string;
  /** Answer text (ticket / request). */
  value: string;
  /** Text shown on the chip. */
  label: string;
  /** Small text after the label. */
  small?: string;
};

export type ExtraOption = ChoiceOption & {
  group: "deliverables" | "scope";
  /** INFO card key (example photo + text). */
  info: string;
  infoAria: string;
  /** Ticket line. */
  receipt: string;
  /** Ticket row id. */
  rid: "x1" | "x2" | "x3" | "x4" | "x5";
};
export type RushOption = ChoiceOption & { receipt: string; rid: "r1" | "r2" };
export type SpeedOption = ChoiceOption & {
  /** Surcharge (photo only), €. */
  price: number;
  tag: string;
  receipt: string;
  /** Only possible for one-day events. */
  oneDay?: boolean;
};
export type MediumOption = ChoiceOption & { photo: boolean; video: boolean; tag: string; name: string };
export type LicenceOption = {
  key: string;
  value: string;
  title: string;
  ds: string;
  ft: string;
  pt?: string;
  /** Licence factor on the production subtotal. */
  factor: number;
  /** Attribution waiver factor with this licence. */
  waiver: number;
  /** Ticket line + sub line. */
  receipt: string;
  receiptSub: string;
  /** Slider: tick labels (wide / narrow), value and note. */
  tick: string;
  tickShort: string;
  slider: string;
  sliderNote: string;
  /** Info card under the slider. */
  info: { t: string; d: string; p: number; n: string };
  /** Waiver tier name ("own channels") — none for "not sure". */
  waiverName: string;
};
export type CreditOption = { key: string; value: string; title: string; ft: string; pt: string };
export type InfoCard = { t: string; img: ImgId; d: string };

export type RangeCfg = {
  aria: string;
  values: number[];
  /** Initial range (values). */
  initial: [number, number];
  ends: [string, string];
  note: string;
  offLabel: string;
  /** Tick labels by index ("€1K"); the last index also gets `ends[1]`. */
  ticks: Record<number, string>;
};

export type QuoteContent = {
  eventTypes: EventType[];
  presets: Record<PresetKey, Preset>;
  /** Saving one of these unsaves the other. */
  exclusive: Partial<Record<PresetKey, PresetKey>>;
  teaser: {
    groups: TeaserGroup[];
    alwaysIncluded: string[];
  };
  medium: MediumOption[];
  extras: ExtraOption[];
  rush: RushOption[];
  speed: SpeedOption[];
  lic: LicenceOption[];
  /** Licence slider order (left → right). */
  licSlider: string[];
  credit: CreditOption[];
  /** Info card when the work is credited (waiver slider at 0). */
  creditInfo: { t: string; d: string; p: number; n: string };
  /** Waiver info card: title prefix + text + note. */
  waiverInfo: { t: string; d: string; n: string };
  info: Record<string, InfoCard>;
  knowledge: { q: string; a: string; tbc?: string }[];
  doneSteps: string[];
  hours: {
    min: number;
    max: number;
    initial: number;
    /** Hours with a tick label. */
    ticks: number[];
    words: string[];
    /** "8 H · A FULL DAY": first phrase whose max ≥ hours. */
    phrases: { max: number; t: string }[];
    ends: [string, string];
  };
  guests: RangeCfg;
  budget: RangeCfg;
  /** Fixed budget brackets (legacy answers) → upper limit in €. */
  budgetBrackets: { key: string; value: string; max: number }[];
  pricing: {
    dayRate: number;
    material: number;
    rushPerDay: number;
    /** Travel day / preparation abroad, in day rates. */
    travel: number;
    prep: number;
    maxDays: number;
  };
};

const LIC_INFO = {
  unsure: { t: "Not sure yet · to discuss", d: "I’ll start from the standard licence, and we decide together once the plans are clearer.", p: 0, n: "Upgrade possible after delivery" },
  standard: {
    t: "Standard licence · 12 months",
    d: "Your website, organic posts on LinkedIn and Instagram, press releases, internal communication, and sharing with the speakers and guests of your event.",
    p: 0,
    n: "Included in your production",
  },
  extended: {
    t: "Extended digital licence · 24 months",
    d: "Everything from the standard licence, plus sponsored posts and ads on social media, online banners, newsletters and e-mail campaigns, and communication with your partners and sponsors.",
    p: 40,
    n: "Of the production subtotal",
  },
  full: {
    t: "Full commercial licence · 36 months",
    d: "Everything from the extended digital licence, plus print advertising such as billboards, magazines and point-of-sale material, publication by third parties, and passing the images on to your agencies or partners.",
    p: 80,
    n: "Of the production subtotal",
  },
};

export const QUOTE_DEFAULTS: QuoteContent = {
  eventTypes: [
    { key: "conference", value: "Conference or summit" },
    { key: "networking", value: "Networking event" },
    { key: "internal", value: "Internal event" },
    { key: "brand", value: "Brand activation or launch" },
    { key: "headshots", value: "Corporate headshots" },
    { key: "other", value: "Other" },
  ],
  presets: {
    rushA: { field: "rush", option: "highlights", name: "Hero rushes · event highlights", tag: "+€100/day" },
    rushB: { field: "rush", option: "keynotes", name: "Hero rushes · keynotes & panels", tag: "+€100/day" },
    next: { field: "speed", option: "next", name: "Next-day delivery", tag: "+€300" },
    express: { field: "speed", option: "express", name: "Express delivery", tag: "+€150" },
    ext: { field: "lic", option: "extended", name: "Paid campaigns licence", tag: "+40%" },
    full: { field: "lic", option: "full", name: "Print & third-party licence", tag: "+80%" },
    waiver: { field: "credit", option: "without", name: "Attribution waiver", tag: "+20–60%" },
    portraits: { field: "extras", option: "portraits", name: "Speaker portraits", tag: "on quote" },
    linkedin: { field: "extras", option: "linkedin", name: "LinkedIn Headshot Activation", tag: "on quote" },
    film: { field: "extras", option: "film", name: "Also on film", tag: "on quote" },
    video: { field: "medium", option: "both", name: "Event video", tag: "+ video day" },
  },
  exclusive: { next: "express", express: "next", ext: "full", full: "ext" },
  teaser: {
    groups: [
      {
        key: "cov",
        tab: "Coverage",
        kicker: "Coverage",
        title: ["What should ", "I capture?"],
        question: "What should I capture?",
        included: { kicker: "[✓] Included", title: "Full photo coverage", text: "Culled and graded 1:1, in an online gallery with print and web JPEG.", chip: "Full photo coverage · included" },
        cards: [
          { pre: "video", kicker: "[+] Motion", title: "Event video", text: "Keynotes, panels and atmosphere.", chip: "Event video" },
          { pre: "portraits", kicker: "[+] On site", title: "Speaker portraits", text: "Short portrait sessions with your speakers.", chip: "Speaker portraits" },
          { pre: "linkedin", kicker: "[+] Activation", title: "LinkedIn Headshot Activation", text: "A pop-up studio for your guests.", chip: "LinkedIn Headshot Activation" },
          { pre: "film", kicker: "[+] Analogue", title: "Also on film", text: "35mm or medium format.", chip: "Also on film" },
        ],
      },
      {
        key: "tur",
        tab: "Turnaround",
        kicker: "Turnaround",
        title: ["How fast do you ", "need them?"],
        question: "How fast do you need them?",
        included: { kicker: "[✓] Included", title: "Delivery in 1 week", text: "The full gallery, culled and graded.", chip: "Delivery in 1 week · included" },
        cards: [
          { pre: "rushA", kicker: "[+] Same evening", title: "Hero rushes · highlights", text: "30 curated images of the day’s best moments.", chip: "Hero rushes · highlights" },
          { pre: "rushB", kicker: "[+] Same evening", title: "Hero rushes · keynotes", text: "30 images of speakers and panels, for LinkedIn.", chip: "Hero rushes · keynotes" },
          { pre: "next", kicker: "[+] One-day events", title: "Next day, 12:00", text: "The full gallery by noon the next day.", chip: "Next day, 12:00" },
          { pre: "express", kicker: "[+] Time-sensitive", title: "Within 3 days", text: "Express delivery of the full gallery.", chip: "Within 3 days" },
        ],
      },
      {
        key: "use",
        tab: "Usage",
        kicker: "Usage",
        title: ["Where will the images ", "be used?"],
        question: "Where will the images be used?",
        included: {
          kicker: "[✓] Included",
          title: "Your and your partners’ social channels",
          text: "Standard licence for your website, organic posts and your guests. 12 months.",
          chip: "Own channels, 12 months · included",
        },
        cards: [
          { pre: "ext", kicker: "[+] 24 months", title: "In paid campaigns", text: "Sponsored posts, online ads and newsletters.", chip: "Also in paid campaigns" },
          { pre: "full", kicker: "[+] 36 months", title: "In print and through third parties", text: "Billboards, magazines and your agencies.", chip: "Also in print and through third parties" },
          { pre: "waiver", kicker: "[+] Any licence", title: "Publish without credit", text: "The waiver follows your licence. The copyright stays with me.", chip: "Publish without credit" },
        ],
      },
    ],
    alwaysIncluded: ["One revision round", "RAW archive for 12 months", "Insured", "A back-up photographer of equal standing, or a full refund"],
  },
  medium: [
    { key: "photo", value: "photo", label: "Photo", photo: true, video: false, tag: "core", name: "Photo" },
    { key: "video", value: "video", label: "Video", photo: false, video: true, tag: "video only", name: "Video" },
    { key: "both", value: "both", label: "Photo & video", photo: true, video: true, tag: "+ video", name: "Photo and video" },
  ],
  extras: [
    { key: "doc", value: "Full photo documentary", label: "Full photo documentary", group: "deliverables", info: "doc", infoAria: "About the full photo documentary", receipt: "FULL PHOTO DOCUMENTARY", rid: "x1" },
    {
      key: "vraw",
      value: "Video recap · raw footage",
      label: "Video event recap · raw footage",
      small: "I film, you receive all the files",
      group: "deliverables",
      info: "vraw",
      infoAria: "About the video recap with raw footage",
      receipt: "VIDEO RECAP · RAW FOOTAGE",
      rid: "x2",
    },
    {
      key: "vedit",
      value: "Video recap · edited & graded",
      label: "Video event recap · edited & graded",
      small: "I film, edit and grade",
      group: "deliverables",
      info: "vedit",
      infoAria: "About the edited video recap",
      receipt: "VIDEO RECAP · EDIT & GRADE",
      rid: "x3",
    },
    { key: "linkedin", value: "LinkedIn Headshot Activation", label: "LinkedIn Headshot Activation", group: "scope", info: "linkedin", infoAria: "About the LinkedIn Headshot Activation", receipt: "LINKEDIN HEADSHOTS", rid: "x4" },
    { key: "film", value: "Also on film", label: "Go analogue · also on film", group: "scope", info: "film", infoAria: "About film", receipt: "ANALOGUE · ON FILM", rid: "x5" },
  ],
  rush: [
    { key: "highlights", value: "Event highlights", label: "Event highlights", small: "the day's best moments", receipt: "HERO RUSHES · HIGHLIGHTS", rid: "r1" },
    { key: "keynotes", value: "Keynotes & panels", label: "Keynotes & panels", small: "speakers and discussions", receipt: "HERO RUSHES · KEYNOTES", rid: "r2" },
  ],
  speed: [
    { key: "standard", value: "Standard, within 1 week", label: "Within 1 week", small: "included", price: 0, tag: "included", receipt: "STANDARD · 1 WEEK" },
    { key: "express", value: "Express, within 3 days", label: "Within 3 days", small: "express", price: 150, tag: "+€150", receipt: "EXPRESS · 3 DAYS" },
    { key: "next", value: "Next day by 12:00", label: "Next day by 12:00", small: "one-day events only", price: 300, tag: "+€300", receipt: "NEXT DAY · 12:00", oneDay: true },
  ],
  lic: [
    {
      key: "standard",
      value: "Standard",
      title: "Our and our partners’ social channels",
      ds: "Your website, organic posts on LinkedIn and Instagram, press releases, internal communication, and sharing with the speakers and guests of your event.",
      ft: "Standard licence · 12 months · worldwide · ",
      pt: "included",
      factor: 0,
      waiver: 0.2,
      receipt: "OWN CHANNELS",
      receiptSub: "12 MONTHS · WORLDWIDE · INCL. SHARING WITH GUESTS",
      tick: "Own channels",
      tickShort: "Own",
      slider: "Own channels",
      sliderNote: "Standard · included",
      info: LIC_INFO.standard,
      waiverName: "own channels",
    },
    {
      key: "extended",
      value: "Extended digital",
      title: "In paid campaigns",
      ds: "Everything above, plus sponsored posts and ads on social media, online banners, newsletters and e-mail campaigns, and communication with your partners and sponsors.",
      ft: "Extended digital licence · 24 months · worldwide · ",
      pt: "+40%",
      factor: 0.4,
      waiver: 0.4,
      receipt: "PAID CAMPAIGNS",
      receiptSub: "24 MONTHS · WORLDWIDE",
      tick: "Paid campaigns",
      tickShort: "Paid",
      slider: "Paid campaigns",
      sliderNote: "Extended digital · +40%",
      info: LIC_INFO.extended,
      waiverName: "paid campaigns",
    },
    {
      key: "full",
      value: "Full commercial",
      title: "In print and through third parties",
      ds: "Everything above, plus print advertising such as billboards, magazines and point-of-sale material, publication by third parties, and passing the images on to your agencies or partners.",
      ft: "Full commercial licence · 36 months · worldwide · ",
      pt: "+80%",
      factor: 0.8,
      waiver: 0.6,
      receipt: "PRINT & THIRD PARTIES",
      receiptSub: "36 MONTHS · WORLDWIDE",
      tick: "Print & third parties",
      tickShort: "Print",
      slider: "Print & third parties",
      sliderNote: "Full commercial · +80%",
      info: LIC_INFO.full,
      waiverName: "print & third parties",
    },
    {
      key: "unsure",
      value: "Not sure yet",
      title: "We’re not sure yet",
      ds: "I’ll start from the standard licence, and we decide together once the plans are clearer.",
      ft: "To discuss · upgrade possible after delivery",
      factor: 0,
      waiver: 0.2,
      receipt: "TO DISCUSS",
      receiptSub: "12 MONTHS · WORLDWIDE · INCL. SHARING WITH GUESTS",
      tick: "Not sure yet",
      tickShort: "Not sure",
      slider: "Not sure yet",
      sliderNote: "To discuss",
      info: LIC_INFO.unsure,
      waiverName: "",
    },
  ],
  licSlider: ["unsure", "standard", "extended", "full"],
  credit: [
    { key: "with", value: "With credit", title: "We’ll credit © Milo Weiler", ft: "", pt: "no extra cost" },
    { key: "without", value: "Without credit", title: "We’d rather publish without credit", ft: "Attribution waiver · ", pt: "follows your licence" },
  ],
  creditInfo: { t: "We’ll credit © Milo Weiler", d: "Every published image carries a small credit, for example in the caption or in the corner of a post.", p: 0, n: "No extra cost" },
  waiverInfo: {
    t: "Attribution waiver · ",
    d: "You publish without the © Milo Weiler credit. The waiver removes the credit, not my copyright, and it doesn’t carry over automatically if you upgrade the licence later.",
    n: "Of the production subtotal, following your licence",
  },
  info: {
    doc: {
      t: "Full photo documentary",
      img: "corp-i-44",
      d: "Documentary coverage of your event, from the first keynote to the last drink. I capture the speakers, the conversations and the atmosphere, and make sure every must-have shot ends up in your gallery.",
    },
    vraw: { t: "Video event recap · raw footage", img: "corp-i-32", d: "I film the keynotes, panels, audience reactions and atmosphere, and you receive all the files." },
    vedit: { t: "Video event recap · edited & graded", img: "corp-i-26", d: "I film the keynotes, panels, audience reactions and atmosphere, then edit and grade the footage into your recap video." },
    portraits: {
      t: "Speaker portraits",
      img: "corp-i-22",
      d: "Short portrait sessions with your speakers and guests on site, in a quiet corner or against your brand wall. Ideal for speaker announcements, press and follow-up posts.",
    },
    groups: { t: "Group photos", img: "corp-i-13", d: "Planned group shots of your team, panels or VIP guests. I direct them quickly, so nobody misses the programme." },
    linkedin: {
      t: "LinkedIn Headshot Activation",
      img: "corp-i-34",
      d: "A pop-up headshot studio at your event. Guests leave with a professional LinkedIn profile picture, and your brand gives them something they actually use.",
    },
    film: { t: "Go analogue · also on film", img: "", d: "A set of images on 35mm or medium-format film alongside the digital coverage, for a different, timeless texture." },
  },
  knowledge: [
    { q: "Can our speakers and guests share the photos?", a: "Yes. Sharing the images with the participants of your event, such as your keynote speaker, is part of the standard licence." },
    {
      q: "Can we upgrade later, even for only a few images?",
      a: "Yes. You can upgrade the licence or add an attribution waiver after delivery, at revised rates. If you only need a handful of images for a paid campaign, mention it in your request and I’ll quote the upgrade for that selection. ",
      tbc: "Milo to confirm",
    },
    { q: "Which one do I need for paid social ads?", a: "The second option, paid campaigns. It covers sponsored posts and ads, so you don’t need the full commercial licence for that." },
    {
      q: "How is the percentage calculated?",
      a: "On the subtotal of the production it applies to: coverage, equipment, post-production and turnaround. Photography and video are licensed separately, so each gets its own line on your ticket.",
    },
    {
      q: "Why can’t I choose the attribution percentage?",
      a: "The surcharge for publishing without credit depends on how widely you use the photos. The wider they reach without my name, the higher the percentage, so the licence you chose sets it for you.",
    },
  ],
  doneSteps: [
    "You receive a confirmation e-mail with a copy of your ticket.",
    "I check the date and send you an exact quotation, or a few questions if something is still open.",
    "You approve the quotation, and a 30% deposit secures your date.",
  ],
  hours: {
    min: 2,
    max: 14,
    initial: 8,
    ticks: [2, 4, 8, 12, 14],
    words: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen"],
    phrases: [
      { max: 3, t: "a short session" },
      { max: 4, t: "half a day" },
      { max: 7, t: "most of the day" },
      { max: 8, t: "a full day" },
      { max: 11, t: "an extended day" },
      { max: Infinity, t: "a long day" },
    ],
    ends: ["2 hours", "14 hours"],
  },
  guests: {
    aria: "Expected guests range",
    values: [10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750],
    initial: [150, 250],
    ends: ["10", "750+"],
    note: "Expected · drag the bar to shift the range",
    offLabel: "Not sure yet",
    ticks: { 0: "10", 6: "50", 9: "100", 14: "250", 19: "500" },
  },
  budget: {
    aria: "Budget range",
    values: [500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 75000],
    initial: [1500, 3000],
    ends: ["€500", "€75K+"],
    note: "Excl. VAT · drag the bar to shift the range",
    offLabel: "Not sure yet",
    ticks: { 0: "€500", 2: "€1K", 6: "€2.5K", 10: "€5K", 13: "€10K", 17: "€25K" },
  },
  budgetBrackets: [
    { key: "u1500", value: "Under €1,500", max: 1500 },
    { key: "1500-3000", value: "€1,500 – €3,000", max: 3000 },
    { key: "3000-5000", value: "€3,000 – €5,000", max: 5000 },
    { key: "5000-10000", value: "€5,000 – €10,000", max: 10000 },
    { key: "o10000", value: "Over €10,000", max: 1e9 },
  ],
  pricing: { dayRate: 850, material: 150, rushPerDay: 100, travel: 0.5, prep: 0.5, maxDays: 10 },
};

/** Studio field name of a budget bracket ("1500-3000" → "b_1500_3000"). */
export const budgetField = (key: string) => `b_${key.replace(/[^a-z0-9]/gi, "_")}`;
