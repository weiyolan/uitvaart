/* Fixed interface labels per language. `uiStrings(lang)` → full set (unknown
   language → EN; corporate block → EN unless the language overrides it). */
import { en, type LocaleStrings, type UiStrings } from "./en";
import { fr } from "./fr";
import { nl } from "./nl";

export type { UiStrings };
export const UI_STRINGS: Record<"nl" | "en" | "fr", LocaleStrings> = { nl, en, fr };

export function uiStrings(lang: string): UiStrings {
  if (lang === "en") return en;
  const l = UI_STRINGS[lang as keyof typeof UI_STRINGS];
  if (!l) return en;
  return { ...l, corporate: { ...en.corporate, ...l.corporate } };
}
