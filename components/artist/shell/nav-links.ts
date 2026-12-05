import type { Locale } from "@/lib/i18n";
import { artistPath, corporatePath, entryPath, homePath } from "@/lib/routes";

/* Where the nav links go. Privé and Corporate are other chapters (own stylesheet): use real <a href>. */
export const navTargets = (locale: Locale) => ({
  site: entryPath(locale),
  home: artistPath(locale),
  prive: homePath(locale),
  corporate: corporatePath(locale),
});
