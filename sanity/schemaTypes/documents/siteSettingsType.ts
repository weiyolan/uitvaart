import { defineField, defineType } from "sanity";
import { CaseIcon, CogIcon, CommentIcon, MenuIcon, SearchIcon, ThListIcon } from "@sanity/icons";
import { SettingsOverviewInput } from "../../components/overviews";

/* Singleton (_id: "siteSettings") — shown in the Studio as "Op elke pagina":
   menu + small labels, the contact section, the footer, business facts
   (footer, contact, LocalBusiness JSON-LD) and the default SEO.
   Field names/paths are unchanged (queries + data depend on them); only
   titles, help, tabs and boxes changed, so every label says where it shows. */
export const siteSettingsType = defineType({
  name: "siteSettings",
  title: "Op elke pagina",
  type: "document",
  icon: CogIcon,
  components: { input: SettingsOverviewInput },
  groups: [
    { name: "nav", title: "Menu & labels", icon: MenuIcon, default: true },
    { name: "contactSection", title: "Contact", icon: CommentIcon },
    { name: "footer", title: "Footer", icon: ThListIcon },
    { name: "business", title: "Bedrijfsgegevens", icon: CaseIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],
  fields: [
    defineField({
      name: "nav",
      title: "Menu-labels",
      description: "Korte woorden in het zijmenu van de homepagina en de links in de footer.",
      type: "object",
      group: "nav",
      fields: [
        defineField({ name: "filosofie", title: "Zijmenu: Filosofie", description: "Homepagina, zijmenu: springt naar de filosofie.", type: "internationalizedArrayString" }),
        defineField({ name: "contact", title: "Zijmenu: Contact", description: "Homepagina, zijmenu: springt naar Contact.", type: "internationalizedArrayString" }),
        defineField({ name: "uitvaart", title: "Footer: link Uitvaart", description: "Footer (elke pagina), kolom Pagina.", type: "internationalizedArrayString" }),
        defineField({ name: "portret", title: "Footer: link Portret", description: "Footer (elke pagina), kolom Pagina.", type: "internationalizedArrayString" }),
        defineField({ name: "huwelijk", title: "Footer: link Huwelijk", description: "Footer (elke pagina), kolom Pagina.", type: "internationalizedArrayString" }),
        defineField({ name: "werk", title: "Footer: link naar homepagina", description: "Footer van de dienstpagina's, kolom Pagina: link terug naar de homepagina. bv. “Werk”.", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "ui",
      title: "Kleine labels per pagina",
      description: "Knoppen en kleine titels die voor alle diensten samen gelden. Per vak staat waar ze verschijnen.",
      type: "object",
      group: "nav",
      fieldsets: [
        { name: "rails", title: "Homepagina: zijmenu", description: "De andere twee (Filosofie, Contact) staan bij Menu-labels hierboven.", options: { collapsible: true, collapsed: false } },
        { name: "showcase", title: "Homepagina: galerij & dienst-rijen", options: { collapsible: true, collapsed: false } },
        { name: "topbar", title: "Bovenbalk (elke pagina)", options: { collapsible: true, collapsed: false } },
        { name: "gallery", title: "Dienstpagina: galerij (deel 5)", options: { collapsible: true, collapsed: false } },
        { name: "formules", title: "Dienstpagina: formules (deel 6)", options: { collapsible: true, collapsed: false } },
        { name: "cross", title: "Dienstpagina: andere diensten (onderaan)", options: { collapsible: true, collapsed: false } },
        // kept for the hidden, unused labels below
        { name: "sectionLabels", title: "Niet gebruikt", options: { collapsible: true, collapsed: true } },
      ],
      fields: [
        defineField({ name: "railWork", title: "Zijmenu: Werk", description: "Springt naar de fotogalerij bovenaan.", type: "internationalizedArrayString", fieldset: "rails" }),
        defineField({ name: "railServices", title: "Zijmenu: Diensten", description: "Springt naar de dienst-rijen.", type: "internationalizedArrayString", fieldset: "rails" }),
        defineField({ name: "railProcess", title: "Zijmenu: Traject", description: "Springt naar het traject.", type: "internationalizedArrayString", fieldset: "rails" }),
        defineField({ name: "showcaseHeading", title: "Kleine regel boven de galerij", description: "Homepagina deel 2, boven de drie foto's.", type: "internationalizedArrayString", fieldset: "showcase" }),
        defineField({ name: "serviceCta", title: "Knop in elke dienst-rij", description: "Homepagina deel 4: de link naar de dienstpagina, bv. “Bekijk de dienst”.", type: "internationalizedArrayString", fieldset: "showcase" }),
        defineField({ name: "themeLabel", title: "Knop licht/donker", description: "Uitleg bij het knopje licht/donker rechtsboven (bij aanwijzen; voor schermlezers).", type: "internationalizedArrayString", fieldset: "topbar" }),
        defineField({ name: "spBack", title: "Dienstpagina: terug-link", description: "Linksboven op elke dienstpagina, terug naar de homepagina.", type: "internationalizedArrayString", fieldset: "topbar" }),
        defineField({ name: "spGalleryOverline", title: "Kleine regel", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "spGalleryTitle", title: "Titel", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "spGalleryNote", title: "Tekst", type: "internationalizedArrayText", fieldset: "gallery" }),
        defineField({ name: "navWhy", title: "Onderschrift kader A", description: "Klein onderschrift onder de eerste galerijfoto (de foto van het eerste scherm).", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "navPiece", title: "Onderschrift kader C", description: "Klein onderschrift onder de derde galerijfoto (de foto van Het stuk). Kader B gebruikt het kleine label bovenaan de dienst.", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "spPopular", title: "Badge op uitgelichte formule", description: "bv. “Meest gekozen”.", type: "internationalizedArrayString", fieldset: "formules" }),
        defineField({ name: "spAsk", title: "Knop op elke formule", description: "Springt naar het aanvraagformulier, bv. “Vraag aan”.", type: "internationalizedArrayString", fieldset: "formules" }),
        defineField({ name: "spCross", title: "Kleine regel boven de kaartjes", description: "Boven de kaartjes van de andere diensten, onderaan elke dienstpagina.", type: "internationalizedArrayString", fieldset: "cross" }),
        // Not rendered anywhere on the site (kept so existing data stays intact).
        defineField({ name: "navHow", title: "Sectielabel: werkwijze", type: "internationalizedArrayString", fieldset: "sectionLabels", hidden: true }),
        defineField({ name: "navPackages", title: "Sectielabel: formules", type: "internationalizedArrayString", fieldset: "sectionLabels", hidden: true }),
        defineField({ name: "navFaq", title: "Sectielabel: vragen", type: "internationalizedArrayString", fieldset: "sectionLabels", hidden: true }),
      ],
    }),
    defineField({
      name: "contactSection",
      title: "Contact",
      description:
        "Het contactblok onderaan de homepagina (deel 8). De knoppen Bel/Mail staan ook onderaan elke dienstpagina. Nummer, e-mail, adres en Instagram komen uit Bedrijfsgegevens.",
      type: "object",
      group: "contactSection",
      fields: [
        defineField({ name: "overline", title: "Kleine regel", type: "internationalizedArrayString" }),
        defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
        defineField({ name: "body", title: "Tekst", type: "internationalizedArrayText" }),
        defineField({ name: "callBtn", title: "Knop: bellen", description: "Ook onderaan elke dienstpagina.", type: "internationalizedArrayString" }),
        defineField({ name: "mailBtn", title: "Knop: mailen", description: "Ook onderaan elke dienstpagina.", type: "internationalizedArrayString" }),
        defineField({ name: "phoneLabel", title: "Label vóór telefoon", description: "In de lijst naast de tekst.", type: "internationalizedArrayString" }),
        defineField({ name: "emailLabel", title: "Label vóór e-mail", type: "internationalizedArrayString" }),
        defineField({ name: "studioLabel", title: "Label vóór adres", type: "internationalizedArrayString" }),
        defineField({ name: "instagramLabel", title: "Label vóór Instagram", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "footer",
      title: "Footer",
      description:
        "Helemaal onderaan elke pagina. Links in de kolom Pagina: Menu & labels. Telefoon, e-mail, adres, BTW en bank: Bedrijfsgegevens.",
      type: "object",
      group: "footer",
      fields: [
        defineField({ name: "tagline", title: "Zin onder de naam", description: "Links in de footer, onder je naam.", type: "internationalizedArrayString" }),
        defineField({ name: "navTitle", title: "Kolomtitel: pagina's", type: "internationalizedArrayString" }),
        defineField({ name: "contactTitle", title: "Kolomtitel: contact", type: "internationalizedArrayString" }),
        defineField({ name: "legalTitle", title: "Kolomtitel: administratief", type: "internationalizedArrayString" }),
        defineField({
          name: "vatLabel",
          title: "Woord vóór het BTW-nummer",
          description: "“BTW” / “VAT” / “TVA”.",
          type: "internationalizedArrayString",
        }),
        defineField({ name: "rights", title: "Copyright-regel", description: "Onderste regel links, bv. “© 2026 Milo Weiler”.", type: "internationalizedArrayString" }),
        defineField({ name: "made", title: "Slotregel", description: "Onderste regel rechts.", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "business",
      title: "Bedrijfsgegevens",
      type: "object",
      group: "business",
      description: "Feiten over de zaak, één keer ingevuld: gebruikt in de footer, het contactblok, je naam bij de filosofie en voor Google (lokale zoekresultaten).",
      fieldsets: [
        { name: "contact", title: "Contact", options: { collapsible: true, collapsed: false } },
        { name: "address", title: "Adres", options: { collapsible: true, collapsed: false } },
        { name: "legal", title: "Administratief (footer)", options: { collapsible: true, collapsed: false } },
        { name: "localSeo", title: "Voor Google (niet zichtbaar)", options: { collapsible: true, collapsed: true } },
      ],
      fields: [
        defineField({ name: "siteName", title: "Naam", description: "Je naam: onder de filosofie, in de footer, in Google en als afzender van mails.", type: "string", validation: (r) => r.required() }),
        defineField({
          name: "jobTitle",
          title: "Beroep",
          description: "Onder je naam bij de filosofie (homepagina), bv. “Analoog fotograaf — Antwerpen & Brussel”.",
          type: "internationalizedArrayString",
        }),
        defineField({ name: "phoneDisplay", title: "Telefoon (zoals getoond)", description: "Zoals het op de site staat, bv. “0476 50 62 09”.", type: "string", fieldset: "contact" }),
        defineField({
          name: "phone",
          fieldset: "contact",
          title: "Telefoon (om te bellen)",
          description: "Internationaal, zonder spaties: voor de Bel-knoppen en Google, bv. +32476506209.",
          type: "string",
        }),
        defineField({ name: "email", title: "E-mail", description: "Mail-knoppen, contactblok en footer.", type: "string", validation: (r) => r.email(), fieldset: "contact" }),
        defineField({ name: "instagramHandle", title: "Instagram-naam", description: "Zoals getoond, bv. “@miloweiler”.", type: "string", fieldset: "contact" }),
        defineField({ name: "instagramUrl", title: "Instagram-link", type: "url", fieldset: "contact" }),
        defineField({ name: "streetAddress", title: "Straat + nummer", type: "string", fieldset: "address" }),
        defineField({ name: "postalCode", title: "Postcode", type: "string", fieldset: "address" }),
        defineField({ name: "city", title: "Gemeente", type: "string", fieldset: "address" }),
        defineField({ name: "countryCode", title: "Landcode", description: "Voor Google, bv. BE.", type: "string", initialValue: "BE", fieldset: "address" }),
        defineField({ name: "vatNumber", title: "BTW-nummer", type: "string", fieldset: "legal" }),
        defineField({ name: "bankName", title: "Bank", type: "string", fieldset: "legal" }),
        defineField({ name: "iban", title: "IBAN", type: "string", fieldset: "legal" }),
        defineField({
          name: "areaServed",
          fieldset: "localSeo",
          title: "Werkgebied",
          description: "Steden/regio's voor lokale zoekresultaten, bv. Antwerpen, Brussel.",
          type: "array",
          of: [{ type: "string" }],
        }),
        defineField({
          name: "geo",
          fieldset: "localSeo",
          title: "Locatie (atelier)",
          description: "Coördinaten van het atelier voor lokale zoekresultaten.",
          type: "geopoint",
        }),
        defineField({
          name: "priceRange",
          fieldset: "localSeo",
          title: "Prijsklasse",
          description: "Optioneel, bv. “€€€”.",
          type: "string",
        }),
      ],
    }),
    defineField({
      name: "seo",
      title: "Google & delen (standaard)",
      description: "Voor pagina's die zelf niets invullen bij Google & delen.",
      type: "seo",
      group: "seo",
    }),
  ],
  preview: {
    prepare() {
      return { title: "Op elke pagina", subtitle: "Menu, contact, footer, bedrijfsgegevens" };
    },
  },
});
