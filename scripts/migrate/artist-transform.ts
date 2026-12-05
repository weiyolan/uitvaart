/* Pure transforms: old studio (erjr84ua, `project` & co.) → new studio (daxfkv44).
 * No I/O here; see artist-import.ts. Tested in artist-transform.test.ts. */
import { CREDIT_ROLES } from "../../lib/artist/categories";
import { slugify } from "../../lib/slug";

export const LANGS = ["nl", "en", "fr"] as const;
type Lang = (typeof LANGS)[number];
export type Locale = Partial<Record<Lang, string | null>> & { _type?: string };

type Ref = { _type: "reference"; _ref: string };
type OldImage = {
  asset?: { _ref?: string; _id?: string; originalFilename?: string; metadata?: { palette?: { darkMuted?: { background?: string } } } };
  hotspot?: Record<string, unknown>;
  crop?: Record<string, unknown>;
};
export type OldAltImage = { _key?: string; alt?: Locale; border?: boolean; position?: unknown; image?: OldImage };
export type OldProject = {
  _id: string;
  title: string;
  subTitle?: string;
  slug?: { current?: string };
  cat: string;
  date?: string;
  location?: Locale;
  description?: Locale;
  mainImage?: OldAltImage;
  otherImages?: OldAltImage[];
  gridCols?: { lg?: number; sm?: number };
  partnerLink?: string;
  seoTitle?: Locale;
  seoDescription?: Locale;
} & Partial<Record<(typeof CREDIT_ROLES)[number], string[] | string>>;
type OldSeo = { seoTitle?: Locale; seoDescription?: Locale; seoImage?: OldImage };

export type Doc = { _id: string; _type: string; [k: string]: unknown };

const ref = (id: string): Ref => ({ _type: "reference", _ref: id });

/** {en,fr,nl} → internationalized array (nl, en, fr order; empty values skipped). */
export function i18n(obj: Locale | string | null | undefined, kind: "String" | "Text") {
  if (!obj) return undefined;
  const src: Locale = typeof obj === "string" ? { en: obj } : obj;
  const out = LANGS.filter((l) => typeof src[l] === "string" && src[l]!.trim()).map((l) => ({
    _key: l,
    _type: `internationalizedArray${kind}Value`,
    language: l,
    value: src[l]!.trim(),
  }));
  return out.length ? out : undefined;
}

export const assetId = (img?: OldImage) => img?.asset?._ref ?? img?.asset?._id;
/** image-<sha1>-<WxH>-<ext> → <sha1> */
export const assetHash = (id: string) => id.split("-")[1];
export const photoId = (asset: string) => `photo-artist-${assetHash(asset)}`;
export const projectId = (slug: string) => `artist-${slug}`;

const stripName = (f?: string) => (f ?? "").replace(/\.[a-z0-9]+$/i, "");

/** One photo doc per asset. `alt` prefers the gallery placement (describes the photo itself). */
export function photoDoc(
  img: OldImage,
  alt: Locale | undefined,
  fallbackTitle: string,
  assetMap: Record<string, string> = {},
): Doc | null {
  const old = assetId(img);
  if (!old) return null;
  const asset = assetMap[old] ?? old;
  const image: Record<string, unknown> = { _type: "image", asset: ref(asset) };
  if (img.hotspot) image.hotspot = { _type: "sanity.imageHotspot", ...strip(img.hotspot) };
  if (img.crop) image.crop = { _type: "sanity.imageCrop", ...strip(img.crop) };
  const doc: Doc = {
    _id: photoId(old),
    _type: "photo",
    title: stripName(img.asset?.originalFilename) || fallbackTitle,
    image,
    credit: "Milo Weiler",
  };
  const a = i18n(alt, "String");
  if (a) doc.alt = a;
  return doc;
}
const strip = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== "_type"));

/** Collect photo docs for a set of projects: gallery alts win over cover alts. */
export function collectPhotos(projects: OldProject[], assetMap: Record<string, string> = {}): Map<string, Doc> {
  const placements = new Map<string, { img: OldImage; alt?: Locale; gallery: boolean; title: string }>();
  for (const p of projects) {
    const add = (ai: OldAltImage | undefined, gallery: boolean) => {
      const id = assetId(ai?.image);
      if (!id || !ai?.image) return;
      const prev = placements.get(id);
      const hasAlt = !!i18n(ai.alt, "String");
      if (!prev || (gallery && !prev.gallery && hasAlt) || (!i18n(prev.alt, "String") && hasAlt))
        placements.set(id, { img: { ...ai.image, ...(prev?.img.hotspot && !ai.image.hotspot ? { hotspot: prev.img.hotspot } : {}) }, alt: ai.alt, gallery, title: p.title });
    };
    add(p.mainImage, false);
    for (const o of p.otherImages ?? []) add(o, true);
  }
  const out = new Map<string, Doc>();
  for (const [id, pl] of placements) {
    const d = photoDoc(pl.img, pl.alt, pl.title, assetMap);
    if (d) out.set(id, d);
  }
  return out;
}

/** Credits in fixed role order; empty roles skipped. */
export function credits(p: OldProject) {
  return CREDIT_ROLES.flatMap((role) => {
    const v = p[role] as string[] | string | undefined; // album is a plain string in the old schema
    const names = (typeof v === "string" ? [v] : (v ?? [])).map((n) => n?.trim()).filter(Boolean) as string[];
    return names.length ? [{ _key: role, _type: "credit", role, names }] : [];
  });
}

export function seoObj(s: OldSeo | undefined, photoFor?: (img: OldImage) => string | undefined) {
  if (!s) return undefined;
  const seo: Record<string, unknown> = { _type: "seo" };
  const t = i18n(s.seoTitle, "String");
  const d = i18n(s.seoDescription, "Text");
  if (t) seo.metaTitle = t;
  if (d) seo.metaDescription = d;
  const og = s.seoImage && photoFor?.(s.seoImage);
  if (og) seo.ogImage = ref(og);
  return Object.keys(seo).length > 1 ? seo : undefined;
}

export function projectDoc(p: OldProject): Doc {
  // Old slugs are kept, but normalized to lowercase ASCII ("talvez-Ão" → "talvez-ao"): valid ids, clean URLs.
  const slug = p.slug?.current ? slugify(p.slug.current) : undefined;
  if (!slug) throw new Error(`project ${p._id} (${p.title}) has no slug`);
  const cover = assetId(p.mainImage?.image);
  if (!cover) throw new Error(`project ${slug} has no mainImage`);
  const doc: Doc = {
    _id: projectId(slug),
    _type: "artistProject",
    title: p.title.trim(),
    slug: { _type: "slug", current: slug },
    categories: [p.cat],
    cover: ref(photoId(cover)),
    gallery: (p.otherImages ?? [])
      .filter((o) => assetId(o.image))
      .map((o, i) => {
        const shot: Record<string, unknown> = { _key: o._key ?? `shot${i}`, _type: "artistShot", photo: ref(photoId(assetId(o.image)!)) };
        if (o.border) shot.border = true;
        const pos = cleanPosition(o.position);
        if (pos) shot.position = pos;
        return shot;
      }),
  };
  if (p.subTitle?.trim()) doc.discipline = p.subTitle.trim();
  if (p.date) doc.date = p.date;
  const loc = i18n(p.location, "String");
  if (loc) doc.location = loc;
  const desc = i18n(p.description, "Text");
  if (desc) doc.description = desc;
  if (p.gridCols && (p.gridCols.lg || p.gridCols.sm)) doc.gridCols = { lg: p.gridCols.lg ?? 24, sm: p.gridCols.sm ?? 24 };
  const c = credits(p);
  if (c.length) doc.credits = c;
  if (p.partnerLink?.trim()) doc.partnerLink = p.partnerLink.trim();
  const seo = seoObj(p);
  if (seo) doc.seo = seo;
  return doc;
}

function cleanPosition(pos: unknown) {
  if (!pos || typeof pos !== "object") return undefined;
  const out: Record<string, unknown> = {};
  for (const bp of ["lg", "sm"] as const) {
    const b = (pos as Record<string, Record<string, unknown> | undefined>)[bp];
    if (!b) continue;
    const box: Record<string, number> = {};
    for (const k of ["x", "y", "width", "height"]) if (typeof b[k] === "number") box[k] = b[k] as number;
    if (Object.keys(box).length) out[bp] = box;
  }
  return Object.keys(out).length ? out : undefined;
}

export type CategoryInput = {
  key: string;
  slug: string;
  order: number;
  name?: Locale;
  shortName?: Locale;
  description?: Locale;
  config?: { bgColor?: string; image?: OldImage };
  seo?: OldSeo;
  latestCover?: OldImage;
};

/** bgColor: homepageConfig value, else the darkMuted palette colour of the cover. */
export function categoryDoc(c: CategoryInput, photoFor: (img: OldImage) => string | undefined): Doc {
  const coverImg = c.config?.image?.asset ? c.config.image : c.latestCover;
  const cover = coverImg && photoFor(coverImg);
  const bg = c.config?.bgColor ?? coverImg?.asset?.metadata?.palette?.darkMuted?.background;
  const doc: Doc = {
    _id: `artistCategory-${c.key}`,
    _type: "artistCategory",
    slug: { _type: "slug", current: c.slug },
    order: c.order,
  };
  const name = i18n(c.name, "String");
  if (name) doc.name = name;
  const short = i18n(c.shortName, "String");
  if (short) doc.shortName = short;
  const desc = i18n(c.description, "Text");
  if (desc) doc.description = desc;
  if (cover) doc.cover = ref(cover);
  if (bg) doc.bgColor = bg;
  const seo = seoObj(c.seo, photoFor);
  if (seo) doc.seo = seo;
  return doc;
}

export function artistPageDoc(home: OldSeo | undefined, photoFor: (img: OldImage) => string | undefined): Doc {
  const doc: Doc = { _id: "artistPage", _type: "artistPage" };
  const seo = seoObj(home, photoFor);
  if (seo) doc.seo = seo;
  return doc;
}

/* ---------- events + corp → existing corporateCase SEO ---------- */

/** Old project slug → corporateCase slug (reviewed 2026-12-05; see docs/artist-port-implementation-plan.md §3.3).
 * Not matched (no case yet, passed on to Milo): blendclub-xl-2024, kraak-kraak-kraak, allemaal-amerikaans. */
export const CORPORATE_MATCH: Record<string, string> = {
  "mastercard-and-scewc": "mastercard-global-smart-city-expo-world-congress",
  "teambuilding-vrt-studios": "vrt-studio-team-day",
  "20km-through-brussels": "vrt-20-km-through-brussels",
  "blendclub-xl-2026": "vrt-blendclub-xl",
  "mastercard-and-eces": "mastercard-uk-excellence-in-consumer-engagement-summit",
  "come-back-at-film-festival-oostende": "eyeworks-come-back-film-festival-oostende",
  "fungtional-autumn-event": "fungtional-autumn-event",
  "fungtional-product-launch": "fungtional-product-launch",
  "branding-refitco": "refitco-the-brand-refitco",
  "70-years-of-tv-vrt": "vrt-70-years-of-television",
  "pensioenfeest-vrt": "vrt-retiree-reunion",
  "vlaanderen-feest-2024": "vrt-vlaanderen-feest",
  "kuleuven-600-years": "ku-leuven-600-years-wetenschap-is-overal",
  "miko-coffee-roaster": "miko-coffee-miko-coffee-roaster",
  "mastercard-money2020": "mastercard-global-money20-20-europe",
  "mnm-back-to-the-90s": "mnm-back-to-the-90-s",
  "bar-auguste-vrt-zomerbar": "vrt-padel-final-at-bar-august",
  "foodmaker-keynote-vrt": "foodmaker-vrt-plan-vrt-foodmaker-keynote",
  // docu projects that are corporate cases on the new site (same shoot: the old file names say so)
  "sporza-news-anchors": "sporza-character-portraits",
  "portraits-of-the-lidl-belgium-team": "lidl-studio-portraits",
};

export function corporateMatch(p: OldProject, cases: { _id: string; slug?: string }[]) {
  const target = CORPORATE_MATCH[p.slug?.current ?? ""];
  return target ? cases.find((c) => c.slug === target) : undefined;
}

/** setIfMissing per field: never overwrites SEO texts that were already written. */
export function corporateSeoPatch(p: OldProject, caseId: string) {
  const t = i18n(p.seoTitle, "String");
  const d = i18n(p.seoDescription, "Text");
  if (!t && !d) return undefined;
  const set: Record<string, unknown> = { seo: { _type: "seo" } };
  if (t) set["seo.metaTitle"] = t;
  if (d) set["seo.metaDescription"] = d;
  return { id: caseId, setIfMissing: set };
}
