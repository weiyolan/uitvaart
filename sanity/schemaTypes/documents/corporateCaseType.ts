import { defineArrayMember, defineField, defineType } from "sanity";
import { ProjectsIcon } from "@sanity/icons";
import { enValue, requireEn } from "../utils";
import { slugify } from "../../../lib/slug";
import { photoOptions } from "../photoFilter";

export const CASE_CATEGORIES = [
  { title: "Event", value: "ev" },
  { title: "Brand", value: "br" },
  { title: "Portrait", value: "po" },
];

/* One document per project on the corporate site ("Selected work" and its
   project pages). Sorted by `order`. Reused elsewhere by reference: the hero
   photo (Homepagina → 1. Bovenaan → Project) and reviews (→ Project). */
export const corporateCaseType = defineType({
  name: "corporateCase",
  title: "Project",
  type: "document",
  icon: ProjectsIcon,
  // New project → at the end of the list (drag to move it: Corporate website → Projecten).
  initialValue: async (_params, { getClient }) => ({
    order: ((await getClient({ apiVersion: "2025-02-19" }).fetch<number | null>(`math::max(*[_type == "corporateCase"].order)`)) ?? 0) + 1,
  }),
  fieldsets: [
    {
      name: "card",
      title: "Op de kaart en de projectpagina",
      options: { collapsible: false },
    },
    { name: "photos", title: "Foto's", options: { collapsible: false } },
  ],
  fields: [
    defineField({
      name: "client",
      fieldset: "card",
      title: "Klant",
      description: "bv. “Mastercard”.",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "title",
      fieldset: "card",
      title: "Titel",
      description:
        "Naam van het project of event. bv. “Personalization Pioneers”.",
      type: "internationalizedArrayString",
      validation: (r) => r.custom(requireEn),
    }),
    defineField({
      name: "slug",
      fieldset: "card",
      title: "Adres van de projectpagina",
      description:
        "Komt in de link: /corporate/work/<dit-stuk>. Klik “Generate” om het uit klant + titel te maken.",
      type: "slug",
      options: {
        source: (doc) =>
          `${(doc as { client?: string }).client ?? ""} ${enValue((doc as { title?: unknown }).title) ?? ""}`,
        maxLength: 80,
        slugify: (input: string) => slugify(input),
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "city",
      fieldset: "card",
      title: "Plaats",
      type: "string",
    }),
    defineField({
      name: "year",
      fieldset: "card",
      title: "Jaar",
      type: "string",
    }),
    defineField({
      name: "discipline",
      fieldset: "card",
      title: "Soort opdracht",
      description: "Klein label op de kaart. bv. “Event”.",
      type: "string",
      initialValue: "Event",
    }),
    defineField({
      name: "categories",
      fieldset: "card",
      title: "Filters",
      description:
        "Onder welke filters dit project verschijnt bij “Selected work”.",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { list: CASE_CATEGORIES, layout: "grid" },
    }),
    defineField({
      name: "description",
      fieldset: "card",
      title: "Korte beschrijving",
      description: "Eén of twee zinnen op de projectpagina.",
      type: "internationalizedArrayText",
    }),
    defineField({
      name: "cover",
      fieldset: "photos",
      title: "Hoofdfoto",
      description: "Op de kaart en bovenaan de projectpagina. Je ziet enkel foto's van de corporate website en nog ongebruikte foto's.",
      type: "reference",
      to: [{ type: "photo" }],
      options: photoOptions("corporate"),
    }),
    defineField({
      name: "photos",
      fieldset: "photos",
      title: "Foto's",
      description:
        "Alle foto's van de projectpagina, in volgorde. Leeg = de kaart toont “Images to add”.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "photo" }], options: photoOptions("corporate") })],
      options: { layout: "grid" },
    }),
    defineField({
      name: "seo",
      title: "Google & delen",
      description: "Optioneel. Leeg = klant + titel en de korte beschrijving.",
      type: "seo",
    }),
    defineField({
      name: "order",
      title: "Volgorde",
      description: "Lager = eerder in de lijst. Makkelijker: sleep in Corporate website → Projecten.",
      type: "number",
      validation: (r) => r.required().integer(),
    }),
  ],
  orderings: [
    {
      title: "Volgorde",
      name: "order",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      client: "client",
      title: "title",
      order: "order",
      media: "cover.image",
    },
    prepare: ({ client, title, order, media }) => ({
      title: `${order ?? "–"}. ${client}`,
      subtitle: enValue(title),
      media,
    }),
  },
});
