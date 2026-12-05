import { SITES, SITE_TYPES, type SiteKey } from "../sites";

/* Photo pickers on a project only offer photos of that site: photos already used
   there, plus photos not used on another site (new uploads included). Keeps the
   1000+ photos of the three sites apart. A photo of another site is not offered
   here (to use it twice, upload it again). */
export function photoOptions(site: SiteKey) {
  const mine = [...SITES.find((s) => s.key === site)!.types] as string[];
  const other = SITE_TYPES.filter((t) => !mine.includes(t));
  return {
    filter: `count(*[references(^._id) && _type in $mine]) > 0 || count(*[references(^._id) && _type in $other]) == 0`,
    filterParams: { mine, other },
  };
}
