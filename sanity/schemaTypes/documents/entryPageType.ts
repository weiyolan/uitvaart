import { defineField, defineType } from "sanity";
import { CaseIcon, HeartIcon, ImagesIcon, SearchIcon, SplitVerticalIcon, TextIcon } from "@sanity/icons";
import { EntryOverviewInput } from "../../components/overviews";

const side = (name: string, title: string, where: string, group: string) =>
  defineField({
    name,
    title,
    description: `${where} van het keuzescherm. Leeg = de standaardtekst.`,
    type: "object",
    group,
    fields: [
      defineField({
        name: "overline",
        title: "Kleine regel bovenaan",
        description: "Kleine letters boven de titel. bv. “Uitvaart · Portret · Huwelijk”.",
        type: "internationalizedArrayString",
      }),
      defineField({ name: "title", title: "Titel", description: "Grote titel van deze helft. bv. “Privé”.", type: "internationalizedArrayString" }),
      defineField({ name: "line", title: "Korte zin", description: "Eén zin onder de titel.", type: "internationalizedArrayString" }),
      defineField({ name: "cta", title: "Knoptekst", description: "Tekst naast de pijl. bv. “Bekijk de website”.", type: "internationalizedArrayString" }),
      defineField({
        name: "photo",
        title: "Achtergrondfoto",
        description: "Vult deze helft. Liefst liggend; het midden van de foto blijft zichtbaar. Leeg = de standaardfoto.",
        type: "reference",
        to: [{ type: "photo" }],
      }),
    ],
  });

/* Singleton (_id: "entryPage") — the full-screen choice between the private, the artist and
   the corporate website at /nl, /en, /fr. */
export const entryPageType = defineType({
  name: "entryPage",
  title: "Keuzescherm",
  type: "document",
  icon: SplitVerticalIcon,
  components: { input: EntryOverviewInput },
  groups: [
    { name: "private", title: "1. Links · Privé", icon: HeartIcon, default: true },
    { name: "artist", title: "2. Midden · Artist", icon: ImagesIcon },
    { name: "corporate", title: "3. Rechts · Corporate", icon: CaseIcon },
    { name: "texts", title: "4. Kleine teksten", icon: TextIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],
  fields: [
    side("privateSide", "Linkerhelft — privé website", "De linkerhelft (op gsm: bovenaan)", "private"),
    side("artistSide", "Midden — artist website", "Het middelste deel (op gsm: in het midden)", "artist"),
    side("corporateSide", "Rechterhelft — corporate website", "De rechterhelft (op gsm: onderaan)", "corporate"),
    defineField({
      name: "centerWord",
      title: "Woordje op de schuine lijn",
      description: "Staat in het midden, op de lijnen tussen de delen. bv. “of”.",
      type: "internationalizedArrayString",
      group: "texts",
    }),
    defineField({
      name: "lastVisited",
      title: "Label ‘laatst bezocht’",
      description: "Klein label op de helft die de bezoeker de vorige keer koos. bv. “Laatst bezocht”.",
      type: "internationalizedArrayString",
      group: "texts",
    }),
    defineField({
      name: "heading",
      title: "Paginatitel voor Google en schermlezers",
      description: "Niet zichtbaar op het scherm. bv. “Milo Weiler — fotograaf”.",
      type: "internationalizedArrayString",
      group: "texts",
    }),
    defineField({ name: "seo", title: "Google & delen", type: "seo", group: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Keuzescherm" }) },
});
