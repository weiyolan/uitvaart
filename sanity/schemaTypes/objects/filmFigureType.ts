import { defineField, defineType } from "sanity";
import { ImageIcon } from "@sanity/icons";
import { nlValue } from "../utils";

/* A film frame: film-stock labelling (always shown) plus an optional real
   scan. While no image is uploaded the frontend renders the striped
   FilmFrame placeholder with these labels. */
export const filmFigureType = defineType({
  name: "filmFigure",
  title: "Fotokader",
  type: "object",
  icon: ImageIcon,
  fields: [
    defineField({
      name: "tag",
      title: "Label linksboven",
      description: "Klein label in de hoek van het kader, bv. “Kodak Portra 400”. Gelijk in alle talen.",
      type: "string",
    }),
    defineField({
      name: "meta",
      title: "Onderschrift",
      description: "Klein onderschrift in het kader, bv. “De mensen samen”. Ook de beschrijving voor Google als de foto geen alt-tekst heeft.",
      type: "internationalizedArrayString",
    }),
    defineField({
      name: "corner",
      title: "Label in de hoek",
      description: "Klein label in de andere hoek, bv. “6×7 · A”. Gelijk in alle talen.",
      type: "string",
    }),
    defineField({
      name: "image",
      title: "Foto",
      description: "Kies een foto uit de Beeldbibliotheek. Leeg = gestreepte plaatshouder met de labels.",
      type: "reference",
      to: [{ type: "photo" }],
    }),
  ],
  preview: {
    // `image.image` follows the photo reference to the photo's image field, so
    // the chosen scan shows as the array-item thumbnail; ImageIcon when empty.
    select: { tag: "tag", corner: "corner", meta: "meta", photo: "image.image" },
    prepare({ tag, corner, meta, photo }) {
      return {
        title: nlValue(meta) || tag || "Fotokader",
        subtitle: [photo ? null : "nog geen foto", tag, corner].filter(Boolean).join(" · "),
        media: photo || ImageIcon,
      };
    },
  },
});
