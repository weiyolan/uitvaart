/* Labels of the artist chapter (/[lang]/artist), split per area so the shell,
   home carousel and project page can be edited independently.
   Every key must exist in en, nl and fr (checked in ui-strings.test.ts). */
import { shell } from "./artist/shell";
import { home } from "./artist/home";
import { project } from "./artist/project";

const build = (l: "en" | "nl" | "fr") => ({ ...shell[l], ...home[l], ...project[l] });
export type ArtistStrings = ReturnType<typeof build>;
export const ARTIST_STRINGS = { en: build("en"), nl: build("nl"), fr: build("fr") };
export const artistStrings = (lang: string): ArtistStrings => ARTIST_STRINGS[lang as "en"] ?? ARTIST_STRINGS.en;
