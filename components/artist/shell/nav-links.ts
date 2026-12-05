import type { Locale } from "@/lib/i18n";
import { entryPath } from "@/lib/routes";

/* The wordmark goes back to the selection page (a real <a href>: other chapters have their own stylesheet). */
export const navTargets = (locale: Locale) => ({ site: entryPath(locale) });
