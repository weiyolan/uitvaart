import { defineField, defineType } from "sanity";
import { OlistIcon } from "@sanity/icons";
import { nlValue } from "../utils";

export const processStepType = defineType({
  name: "processStep",
  title: "Stap",
  type: "object",
  icon: OlistIcon,
  fields: [
    defineField({
      name: "no",
      title: "Nummer",
      description: "Boven de stap, bv. “I” of “01”. Gelijk in alle talen.",
      type: "string",
    }),
    defineField({
      name: "name",
      title: "Naam",
      description: "Korte titel van de stap.",
      type: "internationalizedArrayString",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "text",
      title: "Tekst",
      description: "Uitleg onder de naam.",
      type: "internationalizedArrayText",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { no: "no", name: "name" },
    prepare({ no, name }) {
      return { title: [no, nlValue(name)].filter(Boolean).join(" — ") || "Stap" };
    },
  },
});
