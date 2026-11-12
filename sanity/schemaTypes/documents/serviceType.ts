import { defineArrayMember, defineField, defineType } from "sanity";
import {
  BasketIcon,
  BlockquoteIcon,
  CogIcon,
  DocumentIcon,
  EnvelopeIcon,
  HelpCircleIcon,
  HomeIcon,
  ImagesIcon,
  LinkIcon,
  OlistIcon,
  PackageIcon,
  SearchIcon,
  StarIcon,
} from "@sanity/icons";
import { nlValue } from "../utils";
import { ServiceOverviewInput } from "../../components/overviews";

const SERVICE_SLUGS = ["uitvaart", "portret", "huwelijk"];

/* One document per service (uitvaart / portret / huwelijk), structure-
   controlled with fixed _id "service-<slug>". Carries the full service page,
   its request form, its row on the homepage and its small card at the bottom
   of the other service pages.

   Tabs follow the website: "Dienstpagina" has sub-tabs in page order (Hero →
   Vragen). Field names/paths are unchanged (queries + data depend on them);
   only titles, help, tabs and order changed. */

/* Shared help bits. */
const OVERLINE = "Kleine letters boven de titel van dit deel.";

export const serviceType = defineType({
  name: "service",
  title: "Dienst",
  type: "document",
  icon: ImagesIcon,
  components: { input: ServiceOverviewInput },
  groups: [
    { name: "page", title: "Dienstpagina", icon: DocumentIcon, default: true },
    { name: "contactForm", title: "Aanvraagformulier", icon: EnvelopeIcon },
    { name: "landing", title: "Op de homepagina", icon: HomeIcon },
    { name: "card", title: "Kaartje bij andere diensten", icon: LinkIcon },
    { name: "identity", title: "Basis", icon: CogIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],
  fieldsets: [{ name: "indexFrame", title: "Foto van het kaartje" }],
  fields: [
    /* ---- Detail page ---- */
    defineField({
      name: "page",
      title: "Dienstpagina",
      description: "De pagina /diensten/… van deze dienst. De tabs hieronder volgen de pagina van boven naar onder.",
      type: "object",
      group: "page",
      groups: [
        { name: "hero", title: "1. Bovenaan", icon: StarIcon, default: true },
        { name: "why", title: "2. Waarom", icon: BlockquoteIcon },
        { name: "how", title: "3. Werkwijze", icon: OlistIcon },
        { name: "piece", title: "4. Het stuk", icon: PackageIcon },
        { name: "gallery", title: "5. Galerij", icon: ImagesIcon },
        { name: "packages", title: "6. Formules", icon: BasketIcon },
        { name: "faq", title: "7. Vragen", icon: HelpCircleIcon },
      ],
      fields: [
        defineField({
          name: "crumb",
          title: "Klein label bovenaan",
          description: "Klein label helemaal bovenaan de pagina, bv. “Dienst I”. Ook het onderschrift van galerijkader B.",
          type: "internationalizedArrayString",
          group: "hero",
        }),
        defineField({
          name: "heroVariant",
          title: "Opmaak van het eerste scherm",
          description: "Gecentreerd = titel in het midden, foto eronder. Gesplitst = titel links, foto rechts. Breed = foto over de hele breedte.",
          type: "string",
          group: "hero",
          options: {
            list: [
              { title: "Gecentreerd", value: "centered" },
              { title: "Gesplitst", value: "split" },
              { title: "Breed", value: "wide" },
            ],
            layout: "radio",
          },
          initialValue: "centered",
        }),
        defineField({
          name: "head",
          title: "Eerste scherm",
          description: "Bovenaan de dienstpagina: kleine regel, grote titel op twee regels, korte tekst en de grote foto.",
          type: "object",
          group: "hero",
          fields: [
            defineField({ name: "overline", title: "Kleine regel boven de titel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "titleLine1", title: "Grote titel — regel 1", description: "Ook de titel in Google als Google & delen leeg is.", type: "internationalizedArrayString" }),
            defineField({ name: "titleLine2", title: "Grote titel — regel 2", type: "internationalizedArrayString" }),
            defineField({ name: "sub", title: "Tekst onder de titel", description: "Ook de beschrijving in Google als Google & delen leeg is.", type: "internationalizedArrayText" }),
            defineField({ name: "fig", title: "Grote foto", description: "De foto van het eerste scherm. Ook galerijkader A (deel 5).", type: "filmFigure" }),
          ],
        }),
        defineField({
          name: "why",
          title: "Waarom",
          description: "Deel 2: waarom deze dienst, met een citaat en een foto.",
          type: "object",
          group: "why",
          fields: [
            defineField({ name: "overline", title: "Kleine regel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "lead", title: "Grote inleiding", description: "De grote eerste zin(nen) van dit deel.", type: "internationalizedArrayText" }),
            defineField({
              name: "paragraphs",
              title: "Alinea's",
              description: "De gewone tekst onder de inleiding, één blok per alinea.",
              type: "array",
              of: [defineArrayMember({ type: "localizedParagraph" })],
            }),
            defineField({
              name: "pull",
              title: "Citaat",
              description: "Het grote citaat in dit deel. Regelafbrekingen blijven behouden.",
              type: "internationalizedArrayText",
            }),
            defineField({ name: "fig", title: "Foto", description: "Foto in dit deel. Ook galerijkader B (deel 5).", type: "filmFigure" }),
          ],
        }),
        defineField({
          name: "how",
          title: "Werkwijze",
          description: "Deel 3: hoe het verloopt, stap per stap.",
          type: "object",
          group: "how",
          fields: [
            defineField({ name: "overline", title: "Kleine regel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
            defineField({ name: "note", title: "Tekst naast de titel", type: "internationalizedArrayText" }),
            defineField({
              name: "steps",
              title: "Stappen",
              description: "Eén blok per stap, in volgorde.",
              type: "array",
              of: [defineArrayMember({ type: "processStep" })],
            }),
          ],
        }),
        defineField({
          name: "piece",
          title: "Het stuk",
          description: "Deel 4: wat de klant uiteindelijk krijgt (het boek, de afdrukken …), met kenmerken en een foto.",
          type: "object",
          group: "piece",
          fields: [
            defineField({ name: "overline", title: "Kleine regel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
            defineField({ name: "body", title: "Tekst", type: "internationalizedArrayText" }),
            defineField({
              name: "specs",
              title: "Kenmerken",
              description: "Genummerde lijst naast de tekst, één regel per kenmerk.",
              type: "array",
              of: [defineArrayMember({ type: "localizedItem" })],
            }),
            defineField({ name: "resultLabel", title: "Label op de foto: kop", description: "Klein label op de foto, bovenste woord. bv. “Resultaat”.", type: "internationalizedArrayString" }),
            defineField({ name: "resultValue", title: "Label op de foto: waarde", description: "Klein label op de foto, onder de kop. bv. “Leren boek, 40 pagina's”.", type: "internationalizedArrayString" }),
            defineField({ name: "fig", title: "Foto", description: "Foto in dit deel. Ook galerijkader C (deel 5).", type: "filmFigure" }),
          ],
        }),
        defineField({
          name: "galleryImage",
          title: "Galerij: extra foto (kader D)",
          description:
            "Deel 5 toont vier kaders. A, B en C zijn de foto's van Bovenaan, Waarom en Het stuk; dit is de vierde. Titel en tekst van de galerij zijn voor alle diensten samen: Op elke pagina → Menu & labels → Dienstpagina: galerij.",
          type: "reference",
          to: [{ type: "photo" }],
          group: "gallery",
        }),
        defineField({
          name: "packages",
          title: "Formules",
          description: "Deel 6: de formules/prijzen. De badge “populair” en de knop op elke kaart zijn voor alle diensten samen (Op elke pagina → Menu & labels).",
          type: "object",
          group: "packages",
          fields: [
            defineField({ name: "overline", title: "Kleine regel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
            defineField({ name: "note", title: "Tekst naast de titel", type: "internationalizedArrayText" }),
            defineField({ name: "priceNote", title: "Prijs (op elke kaart)", description: "Onderaan elke formulekaart, bv. “Op aanvraag” of “Vanaf € 1.200”.", type: "internationalizedArrayString" }),
            defineField({
              name: "items",
              title: "Formules",
              description: "Eén kaart per formule. Eén formule = één brede kaart.",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "packageItem",
                  title: "Formule",
                  fields: [
                    defineField({ name: "name", title: "Naam", description: "Titel van de kaart.", type: "internationalizedArrayString" }),
                    defineField({ name: "tagline", title: "Korte zin", description: "Eén regel onder de naam.", type: "internationalizedArrayString" }),
                    defineField({
                      name: "includes",
                      title: "Inbegrepen",
                      description: "De lijst op de kaart, één regel per item.",
                      type: "array",
                      of: [defineArrayMember({ type: "localizedItem" })],
                    }),
                    defineField({ name: "featured", title: "Uitgelicht", description: "Aan = deze kaart valt op en krijgt de badge “populair”.", type: "boolean", initialValue: false }),
                  ],
                  preview: {
                    select: { name: "name", featured: "featured" },
                    prepare({ name, featured }) {
                      return {
                        title: nlValue(name) || "Formule",
                        subtitle: featured ? "Uitgelicht" : undefined,
                      };
                    },
                  },
                }),
              ],
            }),
            defineField({
              name: "bookAddon",
              title: "Optie: leren boek",
              description: "Extra regel op de kaart met een meerprijs, bv. handgemaakt leren boek met Japans papier, +1000€.",
              type: "object",
              options: { collapsible: true, collapsed: true },
              fields: [
                defineField({ name: "enabled", title: "Tonen", type: "boolean", initialValue: false }),
                defineField({ name: "label", title: "Omschrijving", type: "internationalizedArrayString" }),
                defineField({ name: "priceNote", title: "Meerprijs", type: "internationalizedArrayString" }),
              ],
            }),
            defineField({
              name: "koffietafelNote",
              title: "Nota onder de formules",
              description: "Kleine tekst onder de kaarten, bv. dat de koffietafel niet gefotografeerd wordt. Leeg = niet getoond.",
              type: "internationalizedArrayText",
            }),
          ],
        }),
        defineField({
          name: "faq",
          title: "Vragen",
          description: "Deel 7: veelgestelde vragen (openklapbaar). Verschijnen ook als vragen in Google.",
          type: "object",
          group: "faq",
          fields: [
            defineField({ name: "overline", title: "Kleine regel", description: OVERLINE, type: "internationalizedArrayString" }),
            defineField({ name: "title", title: "Titel", type: "internationalizedArrayString" }),
            defineField({
              name: "items",
              title: "Vragen",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "faqItem",
                  title: "Vraag",
                  fields: [
                    defineField({ name: "q", title: "Vraag", type: "internationalizedArrayString" }),
                    defineField({ name: "a", title: "Antwoord", description: "Verschijnt als je de vraag openklapt.", type: "internationalizedArrayText" }),
                  ],
                  preview: {
                    select: { q: "q" },
                    prepare({ q }) {
                      return { title: nlValue(q) || "Vraag" };
                    },
                  },
                }),
              ],
            }),
          ],
        }),
      ],
    }),

    /* ---- Request form (bottom of the service page) ---- */
    defineField({
      name: "contactForm",
      title: "Aanvraagformulier",
      type: "object",
      group: "contactForm",
      description:
        "Deel 8, onderaan de dienstpagina: titel + tekst, het formulier (één vraag per scherm) en de knoppen Bel/Mail (die staan in Op elke pagina → Contact). Leeg = de ingebouwde standaardvragen en -teksten.",
      fieldsets: [
        { name: "intro", title: "Titel en tekst boven het formulier", options: { collapsible: true, collapsed: false } },
        { name: "chrome", title: "Knoppen & meldingen in het formulier", options: { collapsible: true, collapsed: true } },
      ],
      fields: [
        defineField({ name: "overline", title: "Kleine regel", description: "Boven de titel van het aanvraagblok.", type: "internationalizedArrayString", fieldset: "intro" }),
        defineField({ name: "title", title: "Titel", description: "Grote titel boven het formulier.", type: "internationalizedArrayString", fieldset: "intro" }),
        defineField({ name: "intro", title: "Tekst", description: "Korte tekst onder de titel, boven het formulier.", type: "internationalizedArrayText", fieldset: "intro" }),
        defineField({
          name: "steps",
          title: "Vragen",
          description:
            "Eén vraag per scherm, in deze volgorde. Voeg een verplichte e-mailvraag toe zodat de bezoeker een bevestiging ontvangt. Leeg = de standaardvragen.",
          type: "array",
          of: [defineArrayMember({ type: "formStep" })],
        }),
        defineField({ name: "nextLabel", title: "Knop: volgende", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "backLabel", title: "Knop: vorige", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({
          name: "progressLabel",
          title: "Teller",
          description: "Boven elke vraag. Gebruik {current} en {total}, bv. “Vraag {current} van {total}”.",
          type: "internationalizedArrayString",
          fieldset: "chrome",
        }),
        defineField({ name: "reviewLabel", title: "Knop: nakijken", description: "Na de laatste vraag.", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "reviewTitle", title: "Nakijken: titel", description: "Titel van het overzicht vóór verzenden.", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "consentLabel", title: "Toestemming (privacy)", description: "Vinkje bij het nakijken.", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "submitLabel", title: "Knop: verzenden", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "submittingLabel", title: "Knop: verzenden (bezig)", description: "Terwijl het verstuurd wordt, bv. “Bezig…”.", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "successTitle", title: "Gelukt: titel", description: "Na verzenden.", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "successBody", title: "Gelukt: tekst", type: "internationalizedArrayText", fieldset: "chrome" }),
        defineField({ name: "errorBody", title: "Mislukt: tekst", description: "Als verzenden niet lukt.", type: "internationalizedArrayText", fieldset: "chrome" }),
        defineField({ name: "requiredError", title: "Melding: verplicht veld", type: "internationalizedArrayString", fieldset: "chrome" }),
        defineField({ name: "emailError", title: "Melding: ongeldig e-mailadres", type: "internationalizedArrayString", fieldset: "chrome" }),
      ],
    }),

    /* ---- Landing-page row ---- */
    defineField({
      name: "landing",
      title: "Rij op de homepagina",
      description:
        "Deel 4 van de homepagina: één rij per dienst met label, naam, tekst, kenmerken en een knop naar deze pagina. De foto ernaast staat in Homepagina → Foto's per dienst.",
      type: "object",
      group: "landing",
      fields: [
        defineField({ name: "kicker", title: "Klein label boven de naam", description: "bv. “Dienst I — Uitvaart”.", type: "internationalizedArrayString" }),
        defineField({ name: "title", title: "Grote naam", description: "De grote, klikbare titel van de rij.", type: "internationalizedArrayString" }),
        defineField({ name: "why", title: "Tekst", description: "De korte tekst onder de naam.", type: "internationalizedArrayText" }),
        defineField({
          name: "specs",
          title: "Kenmerken",
          description: "Genummerde lijst onder de tekst. Max. 4 worden getoond.",
          type: "array",
          of: [defineArrayMember({ type: "localizedItem" })],
        }),
        defineField({ name: "resultLabel", title: "Label op de foto: kop", description: "Klein label op de foto naast de rij, bovenste woord.", type: "internationalizedArrayString" }),
        defineField({ name: "resultValue", title: "Label op de foto: waarde", description: "Klein label op de foto, onder de kop.", type: "internationalizedArrayString" }),
        // Not rendered anywhere on the site (kept so existing data stays intact).
        defineField({ name: "overline", title: "Overline (niet gebruikt)", type: "internationalizedArrayString", hidden: true }),
        defineField({ name: "bodyTitle", title: "Tekst-kop (niet gebruikt)", type: "internationalizedArrayString", hidden: true }),
        defineField({
          name: "paragraphs",
          title: "Paragrafen (niet gebruikt)",
          type: "array",
          of: [defineArrayMember({ type: "localizedParagraph" })],
          hidden: true,
        }),
      ],
    }),

    /* ---- Card on the other service pages ---- */
    defineField({
      name: "note",
      title: "Korte zin op het kaartje",
      description:
        "Dit kaartje staat onderaan de TWEE ANDERE dienstpagina's (“Andere diensten”), niet op deze pagina en niet op de homepagina. bv. “Een leven, gevierd op film.”",
      type: "internationalizedArrayString",
      group: "card",
    }),
    defineField({
      name: "indexImage",
      title: "Foto",
      description: "Foto uit de Beeldbibliotheek op het kaartje. Leeg = gestreepte plaatshouder met het label hieronder.",
      type: "reference",
      to: [{ type: "photo" }],
      group: "card",
      fieldset: "indexFrame",
    }),
    defineField({
      name: "indexFigLabel",
      title: "Label in het kader",
      description: "Groot label in de plaatshouder, bv. “UITVAART”.",
      type: "internationalizedArrayString",
      group: "card",
      fieldset: "indexFrame",
    }),
    defineField({
      name: "indexFigCorner",
      title: "Hoeknotatie",
      description: "Klein label in de hoek van het kader, bv. “6×7 · I”. Gelijk in alle talen.",
      type: "string",
      group: "card",
      fieldset: "indexFrame",
    }),

    /* ---- Identity ---- */
    defineField({
      name: "name",
      title: "Naam",
      description:
        "De naam van de dienst: onder de homepagina-galerij, op het kaartje bij de andere diensten en in Google. (Menu en footer hebben eigen labels in Op elke pagina.)",
      type: "internationalizedArrayString",
      group: "identity",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Adres (slug)",
      type: "slug",
      group: "identity",
      description: "Vast: bepaalt het webadres /diensten/<slug> in elke taal. Niet wijzigen.",
      readOnly: ({ value }) => Boolean((value as { current?: string } | undefined)?.current),
      validation: (rule) =>
        rule.required().custom((slug) => {
          if (!slug?.current) return "Verplicht";
          if (!SERVICE_SLUGS.includes(slug.current)) {
            return `Moet één van ${SERVICE_SLUGS.join(", ")} zijn`;
          }
          return true;
        }),
    }),
    defineField({
      name: "order",
      title: "Volgorde",
      description: "1–3: volgorde op de homepagina (1 = middelste foto van de galerij, eerste rij) en bij de andere diensten.",
      type: "number",
      group: "identity",
      validation: (rule) => rule.required().min(1).max(3),
    }),
    defineField({
      name: "number",
      title: "Nummer",
      description: "Romeins cijfer op het kaartje bij de andere diensten, bv. “I”. Gelijk in alle talen.",
      type: "string",
      group: "identity",
    }),

    defineField({
      name: "seo",
      title: "Google & delen",
      description: "Hoe deze pagina in Google en bij delen verschijnt. Leeg = titel en tekst van het eerste scherm.",
      type: "seo",
      group: "seo",
    }),
  ],
  orderings: [
    {
      title: "Volgorde",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { name: "name", number: "number", slug: "slug.current" },
    prepare({ name, number, slug }) {
      return {
        title: nlValue(name) || slug || "Dienst",
        subtitle: [number ? `Dienst ${number}` : null, slug ? `/diensten/${slug}` : null].filter(Boolean).join(" · "),
      };
    },
  },
});
