/* CORPORATE_QUERY result → CorporateContent. Empty fields fall back to the
   design's copy; photos are collected into one table keyed by document id. */
import type { CORPORATE_QUERY_RESULT } from "@/sanity/types";
import type { Locale } from "@/lib/i18n";
import type { ContactDetails } from "../contact";
import { contactInfo, vatLine } from "@/lib/business";
import type { CorporateContent, CorporateLinks, Heading, HeadingKey, ImgId, Photo } from "./types";
import { PAGE_DEFAULTS } from "./defaults";
import { MENU_DEFAULTS } from "./menu";
import { APPROACH_DEFAULTS } from "./approach";
import { quoteFromSanity } from "./quote-from-sanity";
import { WORK_DEFAULTS } from "./work";
import camera from "./static/camera.json";
import { slugify } from "@/lib/slug";
import { uiStrings } from "@/lib/ui-strings";

type SanityPhoto = { _id: string; url: string | null; w?: number | null; h?: number | null; alt?: string | null } | null | undefined;

const pick = (v: string | null | undefined, fallback: string) => (v && v.trim() ? v : fallback);
export const caseSlug = (client: string, title: string) => slugify(`${client} ${title}`);

/** "Selected *projects*" → ["Selected ", "projects", ""] */
export function parseHeading(v: string): Heading {
  const m = v.match(/^([\s\S]*?)\*([\s\S]+?)\*([\s\S]*)$/);
  return m ? [m[1], m[2], m[3]] : [v, "", ""];
}

/* Bedrijfsgegevens (Op elke pagina) → header chips, contact sheet, menu, footer, ticket.
   One source for every site (lib/business.ts); an empty field is simply not shown. */
export function contactFrom(b: CORPORATE_QUERY_RESULT["business"] | null | undefined): ContactDetails {
  const c = contactInfo(b);
  return { tel: c.tel, wa: c.wa, disp: c.telDisplay, mail: c.mail };
}

export function businessFrom(b: CORPORATE_QUERY_RESULT["business"] | null | undefined, lang: Locale): CorporateContent["business"] {
  const c = contactInfo(b);
  return { name: c.name, vat: vatLine(c, lang), address: c.address, instagram: c.instagram };
}

export function contentFromSanity(res: CORPORATE_QUERY_RESULT | null | undefined, lang: Locale, links: CorporateLinks): CorporateContent {
  const L = uiStrings(lang).corporate;
  const images: Record<ImgId, Photo> = {};
  const add = (p: SanityPhoto): ImgId => {
    if (!p?.url) return "";
    images[p._id] = { url: p.url, w: p.w ?? undefined, h: p.h ?? undefined, alt: p.alt ?? undefined };
    return p._id;
  };
  for (const p of res?.library ?? []) add(p);
  const page = res?.page;
  const D = PAGE_DEFAULTS;

  const hero = page?.hero;
  // The hero can point at a project: its cover / client · title / city fill the empty fields.
  const heroCase = hero?.project;
  const heroImg = add(hero?.photo) || add(heroCase?.cover);
  const headings = { ...D.headings };
  for (const [k, v] of Object.entries(page?.headings ?? {})) if (v?.trim()) headings[k as HeadingKey] = parseHeading(v);

  const about = page?.about;
  const aboutImg = add(about?.photo);

  const cases = (res?.cases ?? []).map((c) => ({
    slug: c.slug || caseSlug(c.client, c.title),
    order: c.order,
    client: c.client,
    title: c.title,
    city: c.city,
    year: c.year,
    disc: c.disc,
    cat: c.cat,
    desc: c.desc,
    cover: add(c.cover),
    imgs: c.photos.map((p) => add(p)).filter(Boolean),
  }));

  const services = (page?.services ?? []).map((s) => ({ title: s.t, text: s.d, tags: s.tags.filter(Boolean), img: add(s.photo) }));

  const firstCase = cases[0]?.cover || cases[0]?.imgs[0] || "";
  const menu = {
    items: MENU_DEFAULTS.items.map((m) => {
      const e = page?.menu?.[m.id];
      return {
        ...m,
        label: L.menu[m.id],
        blurb: pick(e?.blurb, m.blurb),
        img: add(e?.photo) || (m.id === "work" ? firstCase : m.img),
      };
    }),
  };

  return {
    lang,
    links,
    contact: contactFrom(res?.business),
    hero: {
      lines: [pick(hero?.line1, D.hero.lines[0]), pick(hero?.line2, D.hero.lines[1]), pick(hero?.line3, D.hero.lines[2])],
      lead: pick(hero?.lead, D.hero.lead),
      img: heroImg || D.hero.img,
      alt: heroImg ? pick(hero?.photo?.alt || heroCase?.cover?.alt, D.hero.alt) : D.hero.alt,
      caption: [
        pick(hero?.caption1, heroCase ? `${heroCase.client} · ${heroCase.title}` : D.hero.caption[0]),
        pick(hero?.caption2, heroCase?.city || D.hero.caption[1]),
      ],
    },
    headings,
    services,
    clients: (page?.clients ?? []).filter((c) => c.s).map((c) => ({ name: c.n, logo: c.s as string, shape: c.c })),
    // A review can point at its project: "Event · Berlin" then follows the project.
    reviews: (page?.reviews ?? []).map((r) => ({
      quote: r.q,
      short: r.short,
      tag: r.tag || (r.project ? [r.project.disc, r.project.city].filter(Boolean).join(" · ") : ""),
      name: r.name,
      role: r.role,
    })),
    faq: (page?.faq ?? []).map((g) => ({ category: g.c, items: g.q.map((i) => ({ q: i.q, a: i.a })) })),
    about: {
      p1: pick(about?.p1, D.about.p1),
      p2: pick(about?.p2, D.about.p2),
      based: pick(about?.based, D.about.based),
      across: pick(about?.across, D.about.across),
      languages: pick(about?.languages, D.about.languages),
      img: aboutImg || D.about.img,
      alt: aboutImg ? pick(about?.photo?.alt, D.about.alt) : D.about.alt,
    },
    contactLead: pick(page?.contactLead, D.contactLead),
    cases,
    work: {
      ...WORK_DEFAULTS,
      label: pick(page?.work?.label, WORK_DEFAULTS.label),
      filters: WORK_DEFAULTS.filters.map((f) => ({ ...f, label: pick(page?.work?.filters?.[f.key as "all"], f.label) })),
    },
    menu,
    approach: approachFrom(page?.approach),
    quote: quoteFromSanity(res?.quote, lang),
    ui: L.ui,
    quoteUi: L.quote,
    business: businessFrom(res?.business, lang),
    images,
    camera: camera as CorporateContent["camera"],
  };
}

type SanityApproach = NonNullable<NonNullable<CORPORATE_QUERY_RESULT["page"]>["approach"]>;

/* Steps keep their position (the drawings belong to 1 → 5): an empty step keeps the design's copy. */
function approachFrom(a: SanityApproach | null | undefined): CorporateContent["approach"] {
  const D = APPROACH_DEFAULTS;
  if (!a) return D;
  return {
    ...D,
    heading: a.heading?.trim() ? parseHeading(a.heading) : D.heading,
    lead: pick(a.lead, D.lead),
    ctaKicker: pick(a.ctaKicker, D.ctaKicker),
    ctaText: pick(a.ctaText, D.ctaText),
    steps: D.steps.map((d, i) => {
      const s = a.steps?.[i];
      if (!s?.title?.trim()) return d;
      const paragraphs = s.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const facts = s.facts.filter((f) => f.label.trim()).map((f): [string, string] => [f.label, f.value]);
      return { title: s.title, kicker: pick(s.kicker, d.kicker), paragraphs: paragraphs.length ? paragraphs : d.paragraphs, facts };
    }),
  };
}
