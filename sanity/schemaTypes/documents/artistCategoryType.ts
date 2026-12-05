import { defineField, defineType } from "sanity";
import { FolderIcon } from "@sanity/icons";
import { nlValue } from "../utils";

/* One document per category of the artist website (_id artistCategory-<key>).
   Created by the migration; not via “new document”. */
export const artistCategoryType = defineType({
  name: "artistCategory",
  title: "Categorie (artist)",
  type: "document",
  icon: FolderIcon,
  fields: [
    defineField({
      name: "slug",
      title: "Adres",
      description: "Vast: /artist/<dit-stuk>. Niet wijzigen.",
      type: "slug",
      readOnly: true,
    }),
    defineField({ name: "name", title: "Naam", description: "bv. “Setfotografie”.", type: "internationalizedArrayString" }),
    defineField({ name: "shortName", title: "Korte naam", description: "In het menu. bv. “Sets”.", type: "internationalizedArrayString" }),
    defineField({ name: "description", title: "Beschrijving", description: "Op de kaart van de startpagina van de artist website.", type: "internationalizedArrayText" }),
    defineField({ name: "cover", title: "Foto op de kaart", type: "reference", to: [{ type: "photo" }] }),
    defineField({
      name: "bgColor",
      title: "Achtergrondkleur",
      description: "Hex-kleur achter de kaart, bv. “#4B0E07”.",
      type: "string",
      validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/).error("Gebruik een hex-kleur zoals #4B0E07."),
    }),
    defineField({ name: "order", title: "Volgorde", type: "number", validation: (r) => r.integer() }),
    defineField({ name: "seo", title: "Google & delen", type: "seo" }),
  ],
  orderings: [{ title: "Volgorde", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { name: "name", media: "cover.image", order: "order" },
    prepare: ({ name, media, order }) => ({ title: `${order ?? "–"}. ${nlValue(name) ?? "Categorie"}`, media }),
  },
});
