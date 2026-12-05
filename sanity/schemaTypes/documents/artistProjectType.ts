import { defineArrayMember, defineField, defineType } from "sanity";
import { ImagesIcon, UsersIcon } from "@sanity/icons";
import { nlValue } from "../utils";
import { slugify } from "../../../lib/slug";
import { photoOptions } from "../photoFilter";
import { ARTIST_CATEGORIES, CREDIT_ROLES, OLD_CATEGORY_SLUGS } from "../../../lib/artist/categories";

export const CREDIT_ROLE_TITLES: Record<(typeof CREDIT_ROLES)[number], string> = {
  by: "Gemaakt voor / door (productiehuis)",
  artist: "Artiest",
  album: "Album",
  directed: "Geregisseerd door",
  produced: "Geproduceerd door",
  designed: "Ontworpen door",
  created: "Gecreëerd door",
  developed: "Ontwikkeld door",
  commissioned: "In opdracht van",
};

const box = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "object",
    options: { collapsible: true, collapsed: true, columns: 4 },
    fields: ["x", "y", "width", "height"].map((n) => defineField({ name: n, title: n, type: "number" })),
  });

/* One photo in the gallery of an artist project, with its place on the grid
   (columns on desktop `lg` and phone `sm`). */
export const artistShotType = defineType({
  name: "artistShot",
  title: "Foto in de galerij",
  type: "object",
  fields: [
    defineField({ name: "photo", title: "Foto", type: "reference", to: [{ type: "photo" }], options: photoOptions("artist"), validation: (r) => r.required() }),
    defineField({ name: "border", title: "Kader rond de foto", type: "boolean", initialValue: false }),
    defineField({
      name: "position",
      title: "Plaats op het raster",
      description: "x/y = kolom/rij (begint bij 1), width/height = hoeveel kolommen/rijen. lg = computer, sm = gsm.",
      type: "object",
      options: { collapsible: true, collapsed: true },
      fields: [box("lg", "Computer"), box("sm", "Gsm")],
    }),
  ],
  preview: {
    select: { media: "photo.image", alt: "photo.alt", title: "photo.title" },
    prepare: ({ media, alt, title }) => ({ title: nlValue(alt) || title || "Foto", media }),
  },
});

/* One project on the artist website (/artist/<slug>). */
export const artistProjectType = defineType({
  name: "artistProject",
  title: "Project (artist)",
  type: "document",
  icon: ImagesIcon,
  fieldsets: [{ name: "credits", title: "Credits", options: { collapsible: false } }],
  fields: [
    defineField({ name: "title", title: "Titel", type: "string", validation: (r) => r.required() }),
    defineField({ name: "discipline", title: "Ondertitel", description: "bv. “Feature film” of “Music video”.", type: "string" }),
    defineField({
      name: "slug",
      title: "Adres van de projectpagina",
      description: "Komt in de link: /artist/<dit-stuk>.",
      type: "slug",
      options: { source: "title", maxLength: 80, slugify: (input: string) => slugify(input) },
      validation: (r) =>
        r.required().custom((value) =>
          (OLD_CATEGORY_SLUGS as readonly string[]).includes(value?.current ?? "") ? "Deze slug is gereserveerd (oude categorie-URL)." : true,
        ),
    }),
    defineField({
      name: "categories",
      title: "Categorie",
      description: "Niet meer gebruikt (alle projecten staan in de carousel). Verborgen; de data blijft.",
      hidden: true,
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { list: ARTIST_CATEGORIES.map((c) => ({ title: c.title, value: c.key })), layout: "grid" },
      validation: (r) => r.max(1).error("Kies hoogstens één categorie."),
    }),
    defineField({ name: "date", title: "Datum", type: "date" }),
    defineField({ name: "location", title: "Plaats", description: "bv. “Brussel, België”.", type: "internationalizedArrayString" }),
    defineField({ name: "description", title: "Beschrijving", type: "internationalizedArrayText" }),
    defineField({
      name: "cover",
      title: "Hoofdfoto",
      description: "In de carousel en bovenaan de projectpagina.",
      type: "reference",
      to: [{ type: "photo" }],
      options: photoOptions("artist"),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "gallery",
      title: "Galerij",
      type: "array",
      of: [defineArrayMember({ type: "artistShot" })],
    }),
    defineField({
      name: "gridCols",
      title: "Kolommen van het raster",
      type: "object",
      options: { columns: 2 },
      fields: [
        defineField({ name: "lg", title: "Computer", type: "number", initialValue: 24 }),
        defineField({ name: "sm", title: "Gsm", type: "number", initialValue: 24 }),
      ],
    }),
    defineField({
      name: "credits",
      title: "Credits",
      fieldset: "credits",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "credit",
          icon: UsersIcon,
          fields: [
            defineField({
              name: "role",
              title: "Rol",
              type: "string",
              options: { list: CREDIT_ROLES.map((value) => ({ value, title: CREDIT_ROLE_TITLES[value] })) },
              validation: (r) => r.required(),
            }),
            defineField({ name: "names", title: "Namen", type: "array", of: [defineArrayMember({ type: "string" })] }),
          ],
          preview: {
            select: { role: "role", names: "names" },
            prepare: ({ role, names }) => ({
              title: `${CREDIT_ROLE_TITLES[role as keyof typeof CREDIT_ROLE_TITLES] ?? role}: ${((names as string[]) ?? []).join(", ")}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "partnerLink",
      title: "Link naar de partner",
      fieldset: "credits",
      description: "Website van “Gemaakt voor / door”.",
      type: "url",
    }),
    defineField({ name: "seo", title: "Google & delen", type: "seo" }),
  ],
  orderings: [{ title: "Datum, nieuwste eerst", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { title: "title", cat: "categories.0", date: "date", media: "cover.image" },
    prepare: ({ title, cat, date, media }) => ({
      title,
      subtitle: [ARTIST_CATEGORIES.find((c) => c.key === cat)?.title, date?.slice(0, 4)].filter(Boolean).join(" · "),
      media,
    }),
  },
});
