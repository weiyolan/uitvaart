/* Artist chapter categories. `key` is the stored value on artistProject.categories
   and the suffix of the artistCategory doc id; `slug` is the URL segment.
   docu/studio are defined for a later port (not migrated, not routed yet). */
export const ARTIST_CATEGORIES = [
  { key: "bts", slug: "set-photography", title: "Set-fotografie", order: 1 },
  { key: "art", slug: "personal-work", title: "Persoonlijk werk", order: 2 },
] as const;

export const LATER_ARTIST_CATEGORIES = [
  { key: "docu", slug: "portraits", title: "Portretten", order: 3 },
  { key: "studio", slug: "products", title: "Producten", order: 4 },
] as const;

/* Old category URL segments (/artist/<slug> 308-redirects); a project slug must never equal one. */
export const OLD_CATEGORY_SLUGS = ["set-photography", "personal-work", "portraits", "products"] as const;

export type ArtistCategoryKey = (typeof ARTIST_CATEGORIES)[number]["key"];
export type ArtistCategorySlug = (typeof ARTIST_CATEGORIES)[number]["slug"];

export const artistCategoryBySlug = (slug: string) => ARTIST_CATEGORIES.find((c) => c.slug === slug);
export const artistCategoryByKey = (key: string) => ARTIST_CATEGORIES.find((c) => c.key === key);
export const artistCategoryDocId = (key: string) => `artistCategory-${key}`;

/* Credit roles, in display order. `by` pairs with partnerLink. */
export const CREDIT_ROLES = ["by", "artist", "album", "directed", "produced", "designed", "created", "developed", "commissioned"] as const;
export type CreditRole = (typeof CREDIT_ROLES)[number];
