import { defineArrayMember, defineField, defineType } from "sanity";
import { BillIcon, CaseIcon, CommentIcon, EnvelopeIcon, HelpCircleIcon, ImagesIcon, ListIcon, MenuIcon, ProjectsIcon, SearchIcon, StarIcon, ThListIcon, UserIcon, UsersIcon } from "@sanity/icons";
import { MENU_DEFAULTS } from "../../../components/corporate/content/menu";
import { UI_DEFAULTS } from "../../../components/corporate/content/ui";
import { PAGE_DEFAULTS } from "../../../components/corporate/content/defaults";
import { textsField } from "../corporate-texts";
import { enValue, requireEn } from "../utils";
import { CorporateOverviewInput } from "../../components/overviews";

const str = (name: string, title: string, description: string, required = false) =>
  defineField({
    name,
    title,
    description,
    type: "internationalizedArrayString",
    validation: (rule) => (required ? rule.custom(requireEn) : rule),
  });
const txt = (name: string, title: string, description: string, required = false) =>
  defineField({
    name,
    title,
    description,
    type: "internationalizedArrayText",
    validation: (rule) => (required ? rule.custom(requireEn) : rule),
  });

type Area = keyof typeof UI_DEFAULTS;
/** "Kleine teksten" of one area of the page (content/ui.ts). */
const texts = (area: Area, group: string, description: string, title?: string) =>
  textsField(`${area}Texts`, { title, description, group, defaults: UI_DEFAULTS[area] });

const H = PAGE_DEFAULTS.headings;
const accent = (h: readonly string[]) => `${h[0]}*${h[1]}*${h[2]}`;
/** The big title of a block; the word between *asterisks* gets the accent. */
const heading = (name: string, group: string, d: readonly string[]) =>
  defineField({
    name,
    title: "Titel van het blok",
    description: `De grote titel. Zet het accentwoord tussen *sterretjes*. Leeg = “${accent(d)}”.`,
    type: "internationalizedArrayString",
    group,
  });

/* Singleton (_id: "corporatePage") — the corporate website at /[lang]/corporate.
   English is the source language; an empty NL/FR field shows the English text.
   Leeg = the text of the original design (components/corporate/content/*),
   so the site never shows empty slots. */
export const corporatePageType = defineType({
  name: "corporatePage",
  title: "Corporate homepagina",
  type: "document",
  icon: CaseIcon,
  components: { input: CorporateOverviewInput },
  groups: [
    // In page order, top to bottom (see SANITY.md → Studio UX).
    { name: "hero", title: "1. Bovenaan", icon: StarIcon, default: true },
    { name: "services", title: "2. Diensten", icon: ImagesIcon },
    { name: "clients", title: "3. Klanten", icon: UsersIcon },
    { name: "work", title: "4. Projecten", icon: ProjectsIcon },
    { name: "approach", title: "5. Werkwijze", icon: ListIcon },
    { name: "quote", title: "6. Offerte", icon: BillIcon },
    { name: "voices", title: "7. Reviews", icon: CommentIcon },
    { name: "about", title: "8. Over mij", icon: UserIcon },
    { name: "faq", title: "9. FAQ", icon: HelpCircleIcon },
    { name: "contact", title: "10. Contact", icon: EnvelopeIcon },
    { name: "footer", title: "Footer", icon: ThListIcon },
    { name: "global", title: "Menu & overal", icon: MenuIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],

  fields: [
    defineField({
      name: "hero",
      title: "Bovenaan de corporate website",
      description: "Het eerste scherm: grote titel op drie regels, foto met onderschrift en de tekst eronder.",
      type: "object",
      group: "hero",
      fields: [
        str("line1", "Titel — regel 1 (cursief)", "bv. “Corporate & event”.", true),
        str("line2", "Titel — regel 2", "bv. “photographer”.", true),
        str("line3", "Titel — regel 3", "bv. “in Brussels”.", true),
        txt("lead", "Tekst onder de titel", "Twee zinnen: wat je doet en voor wie.", true),
        defineField({
          name: "project",
          title: "Project van de foto",
          description: "Optioneel: het project waar de grote foto bij hoort. Lege foto / onderschriften nemen dan de hoofdfoto, “klant · titel” en de plaats van dat project over.",
          type: "reference",
          to: [{ type: "corporateCase" }],
        }),
        defineField({
          name: "photo",
          title: "Grote foto",
          description: "Naast de titel. Liggend. Leeg = de hoofdfoto van het project hierboven, anders de keynote-foto uit het ontwerp.",
          type: "reference",
          to: [{ type: "photo" }],
        }),
        str("caption1", "Onderschrift — links", "Klein onder de foto. bv. “Mastercard · Personalization Pioneers”. Leeg = “klant · titel” van het project."),
        str("caption2", "Onderschrift — rechts", "bv. “Berlin”. Leeg = de plaats van het project."),
      ],
    }),
    texts("hero", "hero", "De vier feiten bovenaan (Discipline, Based in …), de knop “Plan a call” en de zin onder de knoppen."),
    heading("servicesHeading", "services", H.services),
    defineField({
      name: "services",
      title: "Diensten",
      description: "De vier diensten, in volgorde (01 → 04). Tekst en foto verschijnen als je over een dienst gaat.",
      type: "array",
      group: "services",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateService",
          fields: [
            str("title", "Naam", "bv. “Event photography”.", true),
            txt("text", "Uitleg", "Twee à drie zinnen.", true),
            defineField({
              name: "tags",
              title: "Trefwoorden",
              description: "Korte lijst onder de uitleg. bv. “Conferences & summits”.",
              type: "array",
              of: [defineArrayMember({ type: "localizedItem" })],
            }),
            defineField({ name: "photo", title: "Foto", type: "reference", to: [{ type: "photo" }] }),
          ],
          preview: { select: { t: "title", media: "photo.image" }, prepare: ({ t, media }) => ({ title: enValue(t) || "—", media }) },
        }),
      ],
    }),
    texts("services", "services", "Het kleine label boven de diensten en de knop “Start a quote for this …”."),
    heading("clientsHeading", "clients", H.clients),
    defineField({
      name: "clients",
      title: "Klantenlogo's",
      description: "De lopende band met logo's. Volgorde = volgorde op de site.",
      type: "array",
      group: "clients",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateClient",
          fields: [
            defineField({ name: "name", title: "Naam", type: "string", validation: (r) => r.required() }),
            defineField({ name: "logo", title: "Logo", description: "PNG of SVG op transparante achtergrond.", type: "reference", to: [{ type: "photo" }], validation: (r) => r.required() }),
            defineField({
              name: "shape",
              title: "Vorm van het logo",
              description: "Bepaalt hoe groot het logo getoond wordt, zodat alle logo's even zwaar ogen.",
              type: "string",
              options: { list: [{ title: "Vierkant", value: "sq" }, { title: "Hoog", value: "t" }, { title: "Breed", value: "w" }, { title: "Normaal", value: "" }], layout: "radio", direction: "horizontal" },
              initialValue: "",
            }),
          ],
          preview: { select: { title: "name", media: "logo.image" } },
        }),
      ],
    }),
    heading("voicesHeading", "voices", H.voices),
    defineField({
      name: "reviews",
      title: "Reviews",
      description: "Wat klanten zeggen. De eerste staat groot; de andere kan je aanklikken.",
      type: "array",
      group: "voices",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateReview",
          fields: [
            txt("quote", "Citaat", "Het volledige citaat.", true),
            str("short", "Korte versie", "Eén zin, voor in de lijst.", true),
            defineField({
              name: "project",
              title: "Project",
              description: "Optioneel: over welk project gaat de review? Leeg “Soort & plaats” = soort opdracht · plaats van dat project.",
              type: "reference",
              to: [{ type: "corporateCase" }],
            }),
            str("tag", "Soort & plaats", "bv. “Event · Berlin”. Leeg = uit het project hierboven."),
            defineField({ name: "name", title: "Naam", type: "string" }),
            str("role", "Functie, bedrijf", "bv. “Head of Events, Mastercard”."),
          ],
          preview: { select: { name: "name", s: "short" }, prepare: ({ name, s }) => ({ title: name || "—", subtitle: enValue(s) }) },
        }),
      ],
    }),
    texts("voices", "voices", "Het kleine label, “Verified client” en de tekst die de speler toont vóór de eerste review."),
    heading("faqHeading", "faq", H.faq),
    defineField({
      name: "faq",
      title: "Veelgestelde vragen",
      description: "Per onderwerp een groep vragen. bv. “Booking & pricing”.",
      type: "array",
      group: "faq",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateFaqGroup",
          fields: [
            str("category", "Onderwerp", "bv. “Booking & pricing”.", true),
            defineField({
              name: "items",
              title: "Vragen",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "corporateFaqItem",
                  fields: [str("q", "Vraag", "", true), txt("a", "Antwoord", "", true)],
                  preview: { select: { q: "q" }, prepare: ({ q }) => ({ title: enValue(q) || "—" }) },
                }),
              ],
            }),
          ],
          preview: { select: { c: "category", items: "items" }, prepare: ({ c, items }) => ({ title: enValue(c) || "—", subtitle: `${items?.length ?? 0} vragen` }) },
        }),
      ],
    }),
    heading("aboutHeading", "about", H.about),
    defineField({
      name: "about",
      title: "Over mij",
      description: "Het blok met je portret: twee alinea's en drie korte feiten.",
      type: "object",
      group: "about",
      fields: [
        defineField({ name: "photo", title: "Portret", description: "Staand. Leeg = het portret uit het ontwerp.", type: "reference", to: [{ type: "photo" }] }),
        txt("p1", "Alinea 1", "Wie je bent en hoe je werkt."),
        txt("p2", "Alinea 2", "Voor wie en waar je werkt."),
        str("based", "Gevestigd in", "bv. “Antwerp and Brussels”."),
        str("across", "Werkgebied", "bv. “Belgium and Europe”."),
        str("languages", "Talen", "bv. “English, Dutch, French”."),
      ],
    }),
    texts("about", "about", "Het kleine label, de namen van de drie feiten en de regel “Also …”."),
    heading("contactHeading", "contact", H.contact),
    defineField({
      name: "contact",
      title: "Contact",
      description: "Het contactblok onderaan. Telefoon en e-mail komen uit Op elke pagina → Bedrijfsgegevens.",
      type: "object",
      group: "contact",
      fields: [txt("lead", "Tekst", "Twee à drie zinnen onder de titel.")],
    }),
    texts("contact", "contact", "Labels in het contactblok en de kop/voet van het live ticket."),
    texts("sheet", "contact", "Het venster dat opent met de knop “Contact” rechtsboven of “Plan a call”.", "Kleine teksten — contactvenster"),
    texts("mobile", "contact", "De balk onderaan op de gsm.", "Kleine teksten — gsm-balk"),
    texts("footer", "footer", "De kolommen van de footer. Naam, BTW-nummer, adres en Instagram komen uit Op elke pagina → Bedrijfsgegevens (gedeeld met de privé website).", "Footer"),
    defineField({
      name: "headings",
      // Old place of the block titles: moved to “Titel van het blok” in each tab
      // (scripts/import-corporate.ts --patch moves the data). Still read as fallback.
      hidden: true,
      deprecated: { reason: "Verhuisd naar de tab van elk blok." },
      title: "Titels per blok (oud)",
      description: "De grote titel van elk blok. Het woord tussen *sterretjes* krijgt het accent (cursief). Leeg = de titel uit het ontwerp.",
      type: "object",
      fields: [
        str("services", "Diensten", "bv. “The *four* services”. Zet het accentwoord tussen *sterretjes*."),
        str("clients", "Klanten", "bv. “*Trusted by* brands, broadcasters & agencies”. Zet het accentwoord tussen *sterretjes*."),
        str("work", "Selected work", "bv. “Selected *projects*”. Zet het accentwoord tussen *sterretjes*."),
        str("quote", "Offerte", "bv. “Build your *quote*”. Zet het accentwoord tussen *sterretjes*."),
        str("voices", "Reviews", "bv. “Client *testimonials*”. Zet het accentwoord tussen *sterretjes*."),
        str("about", "Over mij", "bv. “The photographer *behind* the gallery”. Zet het accentwoord tussen *sterretjes*."),
        str("faq", "FAQ", "bv. “Good to *know*”. Zet het accentwoord tussen *sterretjes*."),
        str("contact", "Contact", "bv. “Tell me about *your event*”. Zet het accentwoord tussen *sterretjes*."),
      ],
    }),
    heading("workHeading", "work", H.work),
    defineField({
      name: "work",
      title: "Label en filters",
      description: "Het blok met de projecten. De projecten zelf (foto's, tekst, volgorde) staan onder Corporate website → Projecten. Leeg = de tekst uit het ontwerp.",
      type: "object",
      group: "work",
      fields: [
        str("label", "Kleine label boven de titel", "bv. “Selected work”."),
        defineField({
          name: "filters",
          title: "Namen van de filters",
          type: "object",
          fields: [
            str("all", "Alles", "bv. “All”."),
            str("ev", "Events", "bv. “Events”."),
            str("br", "Brand", "bv. “Brand”."),
            str("po", "Portretten", "bv. “Portraits”."),
          ],
        }),
      ],
    }),
    texts("work", "work", "De teksten op de projectkaarten (Client, Location …, “View case”)."),
    texts("caseView", "work", "De projectpagina: weergaven, knoppen, de lijst “More projects”.", "Kleine teksten — projectpagina"),
    texts("lightbox", "work", "Een foto in het groot (knoppen vorige/volgende).", "Kleine teksten — foto in het groot"),
    defineField({
      name: "approach",
      title: "Werkwijze (“Let’s talk”)",
      description: "Het blok met de vijf stappen. Leeg = de tekst uit het ontwerp.",
      type: "object",
      group: "approach",
      fields: [
        str("heading", "Titel", "bv. “Let’s *talk*”. Zet het accentwoord tussen *sterretjes*."),
        txt("lead", "Tekst onder de titel", "Twee à drie zinnen."),
        str("ctaKicker", "Kleine regel boven de knoppen", "bv. “Reach me directly”."),
        str("ctaText", "Zin bij de knoppen", "bv. “Start the first step here, and get in contact!”."),
        defineField({
          name: "steps",
          title: "Stappen",
          description: "Precies vijf, in volgorde. De tekeningen horen bij de positie (1 → 5).",
          type: "array",
          validation: (r) => r.max(5),
          of: [
            defineArrayMember({
              type: "object",
              name: "corporateStep",
              fields: [
                str("title", "Titel", "bv. “First contact & briefing”.", true),
                str("kicker", "Kleine regel", "bv. “Start here · I reply within one working day”."),
                txt("text", "Tekst", "Laat een lege regel tussen alinea's."),
                defineField({
                  name: "facts",
                  title: "Feiten",
                  description: "Optioneel: korte rijen label → waarde onder de tekst.",
                  type: "array",
                  of: [
                    defineArrayMember({
                      type: "object",
                      name: "corporateFact",
                      fields: [str("label", "Label", "bv. “Reply”."), str("value", "Waarde", "bv. “Within one working day”.")],
                      preview: { select: { l: "label", v: "value" }, prepare: ({ l, v }) => ({ title: enValue(l) || "—", subtitle: enValue(v) }) },
                    }),
                  ],
                }),
              ],
              preview: { select: { t: "title", k: "kicker" }, prepare: ({ t, k }) => ({ title: enValue(t) || "—", subtitle: enValue(k) }) },
            }),
          ],
        }),
      ],
    }),
    texts("approach", "approach", "Het woordje “Step” bij elke stap."),
    defineField({
      name: "quoteHeading",
      title: "Titel van het blok",
      description: `De grote titel. Zet het accentwoord tussen *sterretjes*. Leeg = “${accent(H.quote)}”. Al de rest van de offerte (kaartjes, stappen, prijzen) staat in Corporate website → Offerte-instellingen.`,
      type: "internationalizedArrayString",
      group: "quote",
    }),
    defineField({
      name: "menu",
      title: "Menu",
      description: "Het volledige-schermmenu: per blok de naam, de korte tekst en de foto die verschijnt als je over de naam gaat. Leeg = de tekst en foto uit het ontwerp.",
      type: "object",
      group: "global",
      fields: MENU_DEFAULTS.items.map((m) =>
        defineField({
          name: m.id,
          title: m.label,
          type: "object",
          options: { collapsible: true, collapsed: true },
          fields: [
            str("label", "Naam in het menu", `bv. “${m.label}”.`),
            txt("blurb", "Korte tekst", `bv. “${m.blurb}”.`),
            defineField({ name: "photo", title: "Foto", description: "Verschijnt rechts als je over de naam gaat.", type: "reference", to: [{ type: "photo" }] }),
          ],
        }),
      ),
    }),
    texts("common", "global", "Knoppen en zinnen die op meerdere plaatsen staan (“Build your quote”, “Call”, “Close ×” …): één keer invullen, overal aangepast.", "Knoppen & zinnen (overal)"),
    texts("header", "global", "De bovenbalk: knoppen Contact, Menu, taal en licht/donker.", "Kleine teksten — bovenbalk"),
    texts("preloader", "global", "Het laadscherm bij het openen van de site.", "Kleine teksten — laadscherm"),
    defineField({ name: "seo", title: "Google & delen", type: "seo", group: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Corporate homepagina" }) },
});
