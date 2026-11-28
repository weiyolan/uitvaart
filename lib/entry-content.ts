import type { Locale } from "./i18n";
import type { Site } from "./routes";

export type EntrySideText = { overline: string; title: string; line: string; cta: string };
export type EntryText = {
  heading: string;
  centerWord: string;
  lastVisited: string;
  sides: Record<Site, EntrySideText>;
};

/* Defaults for the Keuzescherm; any field filled in the Studio wins. */
export const ENTRY_DEFAULTS: Record<Locale, EntryText> = {
  nl: {
    heading: "Milo Weiler — fotograaf in Antwerpen en Brussel",
    centerWord: "of",
    lastVisited: "Laatst bezocht",
    sides: {
      private: {
        overline: "Uitvaart · Portret · Huwelijk",
        title: "Privé",
        line: "Analoge fotografie voor de momenten die blijven.",
        cta: "Naar de privé website",
      },
      corporate: {
        overline: "Events · Brand · Headshots",
        title: "Corporate",
        line: "Event- en bedrijfsfotografie in Brussel, Antwerpen en heel Europa.",
        cta: "Naar de corporate website",
      },
    },
  },
  en: {
    heading: "Milo Weiler — photographer in Antwerp and Brussels",
    centerWord: "or",
    lastVisited: "Last visited",
    sides: {
      private: {
        overline: "Funeral · Portrait · Wedding",
        title: "Private",
        line: "Analogue photography for the moments that stay.",
        cta: "Visit the private site",
      },
      corporate: {
        overline: "Events · Brand · Headshots",
        title: "Corporate",
        line: "Event and corporate photography in Brussels, Antwerp and across Europe.",
        cta: "Visit the corporate site",
      },
    },
  },
  fr: {
    heading: "Milo Weiler — photographe à Anvers et Bruxelles",
    centerWord: "ou",
    lastVisited: "Dernière visite",
    sides: {
      private: {
        overline: "Funérailles · Portrait · Mariage",
        title: "Privé",
        line: "La photographie argentique pour les moments qui restent.",
        cta: "Vers le site privé",
      },
      corporate: {
        overline: "Événements · Marque · Portraits",
        title: "Corporate",
        line: "Photographie d’événements et d’entreprise à Bruxelles, Anvers et dans toute l’Europe.",
        cta: "Vers le site corporate",
      },
    },
  },
};

/* Background colour each site opens on — the page transition fades through it. */
export const SITE_BG: Record<Site, { light: string; dark: string }> = {
  private: { light: "#f6f3ec", dark: "#13120e" },
  corporate: { light: "#0A1A42", dark: "#0A1A42" }, // its preloader is navy in both modes
};

/* Link from the private site's footer to the corporate site (full page load:
   each site brings its own stylesheet). */
export const CORPORATE_LINK_LABEL: Record<Locale, string> = {
  nl: "Corporate & events",
  en: "Corporate & events",
  fr: "Corporate & événements",
};
