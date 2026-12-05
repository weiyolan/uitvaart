/* The three websites as the Studio sees them: which document types belong to
   which site. Used by the photo library (badges, filter), the photo pickers
   (sanity/schemaTypes/photoFilter.ts) and the dashboard. The Keuzescherm
   (entryPage) and photos themselves belong to no site. */
export const SITES = [
  { key: "prive", title: "Privé", tone: "positive", path: "/prive", types: ["homePage", "service", "siteSettings"] },
  { key: "artist", title: "Artist", tone: "caution", path: "/artist", types: ["artistPage", "artistProject"] },
  { key: "corporate", title: "Corporate", tone: "primary", path: "/corporate", types: ["corporatePage", "corporateCase", "corporateQuote"] },
] as const;

export type SiteKey = (typeof SITES)[number]["key"];

export const siteOfType = (type: string): SiteKey | undefined => SITES.find((s) => (s.types as readonly string[]).includes(type))?.key;

/* Every document type that belongs to one of the sites. */
export const SITE_TYPES = SITES.flatMap((s) => s.types as readonly string[]);
