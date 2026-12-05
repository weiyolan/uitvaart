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
  fields: [defineField({ name: "seo", title: "Google & delen", type: "seo" })],
  preview: { prepare: () => ({ title: "Artist website — overzicht" }) },
});
