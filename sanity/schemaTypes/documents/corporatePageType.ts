import { defineArrayMember, defineField, defineType } from "sanity";
import { CaseIcon, CommentIcon, HelpCircleIcon, ImagesIcon, SearchIcon, StarIcon, UsersIcon } from "@sanity/icons";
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
    { name: "faq", title: "5. FAQ", icon: HelpCircleIcon },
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
    defineField({ name: "seo", title: "Google & delen", type: "seo", group: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Corporate homepagina" }) },
});
