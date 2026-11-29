import { defineArrayMember, defineField, defineType } from "sanity";
import { CaseIcon, CommentIcon, EnvelopeIcon, HelpCircleIcon, ImagesIcon, ListIcon, MenuIcon, SearchIcon, StarIcon, TextIcon, UserIcon, UsersIcon } from "@sanity/icons";
import { MENU_DEFAULTS } from "../../../components/corporate/content/menu";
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

/* Singleton (_id: "corporatePage") — the corporate website at /[lang]/corporate.
   English is the source language; an empty NL/FR field shows the English text.
   Leeg = the text of the original design (lib/corporate-content.json and the
   markup defaults), so the site never shows empty slots. */
export const corporatePageType = defineType({
  name: "corporatePage",
  title: "Corporate homepagina",
  type: "document",
  icon: CaseIcon,
  components: { input: CorporateOverviewInput },
  groups: [
    { name: "hero", title: "1. Bovenaan", icon: StarIcon, default: true },
    { name: "services", title: "2. Diensten", icon: ImagesIcon },
    { name: "clients", title: "3. Klanten", icon: UsersIcon },
    { name: "voices", title: "4. Reviews", icon: CommentIcon },
    { name: "about", title: "5. Over mij", icon: UserIcon },
    { name: "faq", title: "6. FAQ", icon: HelpCircleIcon },
    { name: "contact", title: "7. Contact", icon: EnvelopeIcon },
    { name: "headings", title: "Titels per blok", icon: TextIcon },
    { name: "approach", title: "Werkwijze", icon: ListIcon },
    { name: "menu", title: "Menu", icon: MenuIcon },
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
          name: "photo",
          title: "Grote foto",
          description: "Naast de titel. Liggend. Leeg = de keynote-foto uit het ontwerp.",
          type: "reference",
          to: [{ type: "photo" }],
        }),
        str("caption1", "Onderschrift — links", "Klein onder de foto. bv. “Mastercard · Personalization Pioneers”."),
        str("caption2", "Onderschrift — rechts", "bv. “Berlin”."),
      ],
    }),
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
            str("tag", "Soort & plaats", "bv. “Event · Berlin”."),
            defineField({ name: "name", title: "Naam", type: "string" }),
            str("role", "Functie, bedrijf", "bv. “Head of Events, Mastercard”."),
          ],
          preview: { select: { name: "name", s: "short" }, prepare: ({ name, s }) => ({ title: name || "—", subtitle: enValue(s) }) },
        }),
      ],
    }),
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
    defineField({
      name: "contact",
      title: "Contact",
      description: "Het contactblok onderaan. Telefoon en e-mail komen uit Op elke pagina → Bedrijfsgegevens.",
      type: "object",
      group: "contact",
      fields: [txt("lead", "Tekst", "Twee à drie zinnen onder de titel.")],
    }),
    defineField({
      name: "headings",
      title: "Titels per blok",
      description: "De grote titel van elk blok. Het woord tussen *sterretjes* krijgt het accent (cursief). Leeg = de titel uit het ontwerp.",
      type: "object",
      group: "headings",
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
    defineField({
      name: "work",
      title: "Selected work",
      description: "Het blok met de projecten. De projecten zelf staan onder Corporate website → Cases. Leeg = de tekst uit het ontwerp.",
      type: "object",
      group: "headings",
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
    defineField({
      name: "menu",
      title: "Menu",
      description: "Het volledige-schermmenu: per blok de naam, de korte tekst en de foto die verschijnt als je over de naam gaat. Leeg = de tekst en foto uit het ontwerp.",
      type: "object",
      group: "menu",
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
    defineField({ name: "seo", title: "Google & delen", type: "seo", group: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Corporate homepagina" }) },
});
