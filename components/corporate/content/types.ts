/* Content model of the corporate site. Everything the components render comes
   from here; content/from-sanity.ts builds it from CORPORATE_QUERY, falling back
   to the defaults in the per-area files (menu, approach, quote). */
import type { Locale } from "@/lib/i18n";
import type { ContactDetails } from "../contact";
import type { MenuContent } from "./menu";
import type { ApproachContent } from "./approach";
import type { QuoteContent } from "./quote";
import type { WorkContent } from "./work";
import type { QuoteUiTexts, UiTexts } from "./ui";

/** Photo document id (Sanity), e.g. "corp-i-47" or "corp-g-mc-00". */
export type ImgId = string;

export type CameraMeta = { w: number; h: number; dpi: number; cam: string; ss: string; ap: string; iso: number; fl: string; dt?: string; fn: string };

export type Photo = { url: string; w?: number; h?: number; alt?: string };

/** Heading in three parts: before / *accent* / after. */
export type Heading = [string, string, string];
export type HeadingKey = "services" | "clients" | "work" | "quote" | "voices" | "about" | "faq" | "contact";

export type Service = { title: string; text: string; tags: string[]; img: ImgId };
export type Client = { name: string; logo: string; shape: string };
export type Review = { quote: string; short: string; tag: string; name: string; role: string };
export type FaqGroup = { category: string; items: { q: string; a: string }[] };
export type Case = {
  slug: string;
  order: number;
  client: string;
  title: string;
  city: string;
  year: string;
  disc: string;
  /** "ev" | "br" | "po" … (work filters) */
  cat: string[];
  desc: string;
  cover: ImgId;
  imgs: ImgId[];
};

export type CorporateLinks = {
  private: string;
  entry: string;
  lang: Record<Locale, string>;
};

export type CorporateContent = {
  lang: Locale;
  links: CorporateLinks;
  contact: ContactDetails;
  hero: { lines: [string, string, string]; lead: string; img: ImgId; alt: string; caption: [string, string] };
  headings: Record<HeadingKey, Heading>;
  services: Service[];
  clients: Client[];
  reviews: Review[];
  faq: FaqGroup[];
  about: { p1: string; p2: string; based: string; across: string; languages: string; img: ImgId; alt: string };
  contactLead: string;
  cases: Case[];
  work: WorkContent;
  menu: MenuContent;
  approach: ApproachContent;
  quote: QuoteContent;
  /** Small texts per area (labels, buttons, hints): content/ui.ts. */
  ui: UiTexts;
  /** Small texts of the quote teaser, builder and ticket. */
  quoteUi: QuoteUiTexts;
  /** Bedrijfsgegevens (siteSettings, shared with the private site). */
  business: { name: string; vat: string; address: string; instagram: { url: string; handle: string } | null };
  /** Every photo referenced anywhere above, by id. */
  images: Record<ImgId, Photo>;
  /** Camera data shown in the cursor / work OSD, by photo id (static, from the shoot files). */
  camera: Record<ImgId, CameraMeta>;
};
