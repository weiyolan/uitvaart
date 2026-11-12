import { defineField, defineType } from "sanity";
import { SearchIcon } from "@sanity/icons";

/* Reusable SEO object — optional overrides; pages fall back to their own
   content (coalesced in GROQ) when these are empty. */
export const seoType = defineType({
  name: "seo",
  title: "Google & delen",
  type: "object",
  icon: SearchIcon,
  fields: [
    defineField({
      name: "metaTitle",
      title: "Titel in Google",
      description: "De blauwe titel in Google en de titel in het browsertabblad. Leeg = de standaard (zie hierboven).",
      type: "internationalizedArrayString",
    }),
    defineField({
      name: "metaDescription",
      title: "Beschrijving in Google",
      description: "± 150 tekens. De grijze tekst onder de titel in Google, en bij delen op WhatsApp/Facebook.",
      type: "internationalizedArrayText",
    }),
    defineField({
      name: "ogImage",
      title: "Foto bij delen",
      description: "Foto die verschijnt als iemand de link deelt (WhatsApp, Facebook …). Liefst liggend, 1200×630. Leeg = de standaardfoto uit Op elke pagina.",
      type: "reference",
      to: [{ type: "photo" }],
    }),
    defineField({
      name: "noIndex",
      title: "Verbergen voor Google",
      description: "Aan = deze pagina verschijnt niet in Google. Normaal uit laten.",
      type: "boolean",
      initialValue: false,
    }),
  ],
});
