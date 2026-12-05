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
    { name: "nav", title: "Kleine titels", icon: MenuIcon, default: true },
    { name: "contactSection", title: "Contact", icon: CommentIcon },
    { name: "footer", title: "Footer", icon: ThListIcon },
    { name: "business", title: "Bedrijfsgegevens", icon: CaseIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],
  fields: [
    defineField({
      name: "ui",
      title: "Kleine titels",
      description: "Titels die voor alle diensten samen gelden. Knoppen en menu-labels liggen vast in de code (lib/ui-strings).",
      type: "object",
      group: "nav",
      fieldsets: [
        { name: "showcase", title: "Homepagina: galerij & dienst-rijen", options: { collapsible: true, collapsed: false } },
        { name: "gallery", title: "Dienstpagina: galerij (deel 5)", options: { collapsible: true, collapsed: false } },
      ],
      fields: [
        defineField({ name: "showcaseHeading", title: "Kleine regel boven de galerij", description: "Homepagina deel 2, boven de drie foto's.", type: "internationalizedArrayString", fieldset: "showcase" }),
        defineField({ name: "spGalleryOverline", title: "Kleine regel", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "spGalleryTitle", title: "Titel", type: "internationalizedArrayString", fieldset: "gallery" }),
        defineField({ name: "spGalleryNote", title: "Tekst", type: "internationalizedArrayText", fieldset: "gallery" }),
      ],
    }),
    defineField({
      name: "contactSection",
      title: "Contact",
      description:
        "Het contactblok onderaan de homepagina (deel 8). De knoppen Bel/Mail staan ook onderaan elke dienstpagina; de labels vóór telefoon, e-mail en Instagram ook in het contactvenster van de artist website. Nummer, e-mail, adres en Instagram zelf komen altijd uit Bedrijfsgegevens.",
      type: "object",
      group: "contactSection",
      fields: [
        defineField({ name: "overline", title: "Kleine regel", type: "internationalizedArrayString" }),
        defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
        defineField({ name: "body", title: "Tekst", type: "internationalizedArrayText" }),
        defineField({ name: "callBtn", title: "Knop: bellen", description: "Alleen het woord, bv. “Bel”: het nummer uit Bedrijfsgegevens wordt er automatisch achter gezet. Ook onderaan elke dienstpagina.", type: "internationalizedArrayString" }),
        defineField({ name: "mailBtn", title: "Knop: mailen", description: "Ook onderaan elke dienstpagina.", type: "internationalizedArrayString" }),
        defineField({ name: "phoneLabel", title: "Label vóór telefoon", description: "In de lijst naast de tekst en in het contactvenster (artist).", type: "internationalizedArrayString" }),
        defineField({ name: "emailLabel", title: "Label vóór e-mail", description: "Idem.", type: "internationalizedArrayString" }),
        defineField({ name: "studioLabel", title: "Label vóór adres", type: "internationalizedArrayString" }),
        defineField({ name: "instagramLabel", title: "Label vóór Instagram", description: "Idem.", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "footer",
      title: "Footer",
      description:
        "Helemaal onderaan de privé website (homepagina + dienstpagina's). Telefoon, e-mail, adres, BTW, bank en de copyright-regel (“© jaar naam”) komen automatisch uit Bedrijfsgegevens. De corporate footer gebruikt dezelfde Bedrijfsgegevens; de artist website heeft geen footer maar een contactvenster.",
      type: "object",
      group: "footer",
      fields: [
        defineField({ name: "tagline", title: "Zin onder de naam", description: "Links in de footer, onder je naam.", type: "internationalizedArrayString" }),
        defineField({
          name: "rights",
          title: "Copyright-regel (oud)",
          description: "Niet meer gebruikt: wordt automatisch “© jaar + naam uit Bedrijfsgegevens”.",
          type: "internationalizedArrayString",
          hidden: true,
          deprecated: { reason: "Automatisch: © jaar + Bedrijfsgegevens → Naam." },
        }),
        defineField({ name: "made", title: "Slotregel", description: "Onderste regel rechts.", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "business",
      title: "Bedrijfsgegevens",
      type: "object",
      group: "business",
      description:
        "Feiten over de zaak, één keer ingevuld en de enige bron voor alle drie de websites: privé (footer, contactblok, Bel/Mail-knoppen, je naam bij de filosofie), corporate (header, contactvenster, menu, footer, offerte-ticket), artist (contactvenster), de bevestigingsmails en Google. Leeg veld = die regel wordt niet getoond.",
      fieldsets: [
        { name: "contact", title: "Contact", options: { collapsible: true, collapsed: false } },
        { name: "address", title: "Adres", options: { collapsible: true, collapsed: false } },
        { name: "legal", title: "Administratief (footers, contactvenster artist, offerte)", options: { collapsible: true, collapsed: false } },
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
        defineField({ name: "email", title: "E-mail", description: "Mail-knoppen, contactblok, contactvensters en footers.", type: "string", validation: (r) => r.email(), fieldset: "contact" }),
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
      return { title: "Op elke pagina", subtitle: "Bedrijfsgegevens (alle websites), contact, footer" };
    },
  },
});
