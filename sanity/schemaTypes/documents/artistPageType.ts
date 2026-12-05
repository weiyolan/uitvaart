import { defineField, defineType } from "sanity";
import { ImagesIcon } from "@sanity/icons";
import { ArtistOverviewInput } from "../../components/overviews";

/* Singleton (_id: "artistPage") — the start page of the artist website (/artist). */
export const artistPageType = defineType({
  name: "artistPage",
  title: "Artist website",
  type: "document",
  icon: ImagesIcon,
  components: { input: ArtistOverviewInput },
  fields: [
    defineField({
      name: "cover",
      title: "Cover (keuzescherm)",
      description: "Foto voor het Artist-paneel op het keuzescherm (/nl). Leeg = cover van het nieuwste project.",
      type: "reference",
      to: [{ type: "photo" }],
    }),
    defineField({ name: "seo", title: "Google & delen", type: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Artist website — overzicht" }) },
});
