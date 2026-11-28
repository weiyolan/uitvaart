import type { CORPORATE_QUERY_RESULT } from "@/sanity/types";
import staticContent from "@/lib/corporate-content.json";
import { MARKUP_DEFAULTS, type CorporateProps } from "./markup";
import { DEFAULT_CONTACT, type ContactDetails } from "./contact";

type Data = typeof staticContent;
/* What Sanity replaces; the rest of the engine data (line art, camera data,
   quote-builder details) stays in the client bundle. */

export type CorporateOverrides = Partial<Pick<Data, "SERV" | "LOGOS" | "REV" | "FAQ" | "PROJ">> & {
  CT?: ContactDetails;
  IMG?: Record<string, string>;
  IMGD?: Record<string, [number, number]>;
};

type Photo = { _id: string; url: string | null; w: number | null; h: number | null } | null | undefined;

const pick = (v: string | null | undefined, fallback: string) => (v && v.trim() ? v : fallback);

/* Turns the CORPORATE_QUERY result into markup props + engine overrides.
   Sanity photos join the engine's image table under their document id. */
type Links = Pick<CorporateProps, "privateHref" | "entryHref" | "langEnHref" | "langNlHref" | "langFrHref" | "langEnCls" | "langNlCls" | "langFrCls">;

export function buildCorporate(res: CORPORATE_QUERY_RESULT | null | undefined, links: Links) {
  const IMG: Record<string, string> = {};
  const IMGD: Record<string, [number, number]> = {};
  const add = (p: Photo, width = 1800) => {
    if (!p?.url) return "";
    IMG[p._id] = `${p.url}?w=${width}&fit=max&auto=format&q=82`;
    if (p.w && p.h) IMGD[p._id] = [p.w, p.h];
    return p._id;
  };

  const page = res?.page;
  const hero = page?.hero;
  const props: CorporateProps = {
    ...MARKUP_DEFAULTS,
    ...links,
    heroLine1: pick(hero?.line1, MARKUP_DEFAULTS.heroLine1),
    heroLine2: pick(hero?.line2, MARKUP_DEFAULTS.heroLine2),
    heroLine3: pick(hero?.line3, MARKUP_DEFAULTS.heroLine3),
    heroLead: pick(hero?.lead, MARKUP_DEFAULTS.heroLead),
    heroCap1: pick(hero?.caption1, MARKUP_DEFAULTS.heroCap1),
    heroCap2: pick(hero?.caption2, MARKUP_DEFAULTS.heroCap2),
    heroImg: add(hero?.photo, 2400) || MARKUP_DEFAULTS.heroImg,
    heroAlt: hero?.photo ? pick(hero.photo.alt, MARKUP_DEFAULTS.heroAlt) : MARKUP_DEFAULTS.heroAlt,
  };

  // "Selected *projects*" → before / accent / after
  for (const [k, v] of Object.entries(page?.headings ?? {})) {
    if (!v?.trim()) continue;
    const m = v.match(/^([\s\S]*?)\*([\s\S]+?)\*([\s\S]*)$/);
    const [a, b, c] = m ? [m[1], m[2], m[3]] : [v, "", ""];
    Object.assign(props, { [`h_${k}_a`]: a, [`h_${k}_b`]: b, [`h_${k}_c`]: c });
  }
  const about = page?.about;
  props.aboutP1 = pick(about?.p1, props.aboutP1);
  props.aboutP2 = pick(about?.p2, props.aboutP2);
  props.aboutBased = pick(about?.based, props.aboutBased);
  props.aboutAcross = pick(about?.across, props.aboutAcross);
  props.aboutLangs = pick(about?.languages, props.aboutLangs);
  if (about?.photo?.url) {
    props.aboutImg = add(about.photo, 1400);
    props.aboutAlt = pick(about.photo.alt, props.aboutAlt);
  }
  props.contactLead = pick(page?.contactLead, props.contactLead);

  const b = res?.business;
  const tel = b?.phone?.replace(/[^\d+]/g, "") || DEFAULT_CONTACT.tel;
  const CT: ContactDetails = {
    tel,
    wa: tel.replace(/^\+/, ""),
    disp: b?.phoneDisplay || (b?.phone ? b.phone : DEFAULT_CONTACT.disp),
    mail: b?.email || DEFAULT_CONTACT.mail,
  };
  Object.assign(props, {
    telHref: `tel:${CT.tel}`,
    mailHref: `mailto:${CT.mail}`,
    waHref: `https://wa.me/${CT.wa}`,
    phoneDisplay: CT.disp,
    email: CT.mail,
    ariaCall: `Call ${CT.disp}`,
    ariaCallMilo: `Call Milo, ${CT.disp}`,
    ariaMail: `E-mail ${CT.mail}`,
  });

  const o: CorporateOverrides = { CT };
  if (page?.services?.length) {
    o.SERV = page.services.map((s, i) => ({ t: s.t, d: s.d, tags: s.tags.filter(Boolean), img: add(s.photo) || staticContent.SERV[i]?.img || "" }));
  }
  if (page?.clients?.length) {
    o.LOGOS = page.clients.filter((c) => c.s).map((c) => ({ s: c.s as string, n: c.n, c: c.c }));
  }
  if (page?.reviews?.length) o.REV = page.reviews;
  if (page?.faq?.length) o.FAQ = page.faq.map((g) => ({ c: g.c, q: g.q.map((i) => [i.q, i.a]) }));
  if (res?.cases?.length) {
    o.PROJ = res.cases.map((c) => ({
      order: c.order,
      client: c.client,
      title: c.title,
      city: c.city,
      year: c.year,
      disc: c.disc,
      cat: c.cat.join(" "),
      desc: c.desc,
      cover: add(c.cover),
      imgs: c.photos.map((p) => add(p)).filter(Boolean),
    })) as Data["PROJ"];
  }
  if (Object.keys(IMG).length) {
    o.IMG = IMG;
    o.IMGD = IMGD;
  }

  return {
    props,
    overrides: o,
    seo: page?.seo,
  };
}
