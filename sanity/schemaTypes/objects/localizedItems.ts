import { defineField, defineType } from "sanity";
import { nlValue } from "../utils";

/* The internationalized-array plugin localizes fields, not array members —
   so arrays of localized strings/paragraphs wrap each entry in an object. */

export const localizedItemType = defineType({
  name: "localizedItem",
  title: "Regel",
  type: "object",
  fields: [
    defineField({
      name: "value",
      title: "Tekst",
      type: "internationalizedArrayString",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { value: "value" },
    prepare({ value }) {
      return { title: nlValue(value) || "—" };
    },
  },
});

export const localizedParagraphType = defineType({
  name: "localizedParagraph",
  title: "Alinea",
  type: "object",
  fields: [
    defineField({
      name: "text",
      title: "Tekst",
      type: "internationalizedArrayText",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { text: "text" },
    prepare({ text }) {
      return { title: nlValue(text) || "—" };
    },
  },
});
