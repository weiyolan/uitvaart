import { defineArrayMember, defineField, defineType } from "sanity";
import {
  BlockquoteIcon,
  HomeIcon,
  ImageIcon,
  ImagesIcon,
  OlistIcon,
  SearchIcon,
  StarIcon,
  UserIcon,
} from "@sanity/icons";
import { nlValue } from "../utils";
import { HomeOverviewInput } from "../../components/overviews";

/* Singleton (_id: "homePage") — the landing page.
   Tabs follow the page from top to bottom. Field names/paths are unchanged
   (queries + data depend on them); only titles, help, tabs and order changed.
   The three service rows' *texts* live on the Dienst documents; their photos
   live here under "Foto's per dienst". The overview on top
   (components/overviews.tsx) maps every part of the page to its field. */
export const homePageType = defineType({
  name: "homePage",
  title: "Homepagina",
  type: "document",
  icon: HomeIcon,
  components: { input: HomeOverviewInput },
  groups: [
    { name: "hero", title: "1. Bovenaan", icon: StarIcon, default: true },
    { name: "showcase", title: "2. Foto's per dienst", icon: ImagesIcon },
    { name: "philosophy", title: "3. Filosofie", icon: UserIcon },
    { name: "gallery", title: "5. Extra galerij", icon: ImageIcon },
    { name: "process", title: "6. Traject", icon: OlistIcon },
    { name: "closing", title: "7. Slot", icon: BlockquoteIcon },
    { name: "seo", title: "Google & delen", icon: SearchIcon },
  ],
  fields: [
    defineField({
      name: "hero",
      title: "Bovenaan de homepagina",
      description: "Het eerste scherm: kleine regel, grote titel op twee regels, korte tekst en de scroll-hint.",
      type: "object",
      group: "hero",
      fields: [
        defineField({
          name: "overline",
          title: "Kleine regel boven de titel",
          description: "Kleine letters helemaal bovenaan, boven de grote titel. bv. “Analoge fotografie”.",
          type: "internationalizedArrayString",
        }),
        defineField({
          name: "titleLine1",
          title: "Grote titel — regel 1",
          description: "Eerste regel van de grote titel op het eerste scherm.",
          type: "internationalizedArrayString",
        }),
        defineField({
          name: "titleLine2",
          title: "Grote titel — regel 2",
          description: "Tweede regel van de grote titel (cursief/anders gezet).",
          type: "internationalizedArrayString",
        }),
        defineField({
          name: "sub",
          title: "Tekst onder de titel",
          description: "Eén of twee zinnen onder de grote titel.",
          type: "internationalizedArrayText",
        }),
        defineField({
          name: "cue",
          title: "Scroll-hint",
          description: "Klein woordje onderaan het eerste scherm dat uitnodigt om te scrollen. bv. “Scroll”.",
          type: "internationalizedArrayString",
        }),
        defineField({
          name: "cta",
          title: "Knop in het slot (onderaan)",
          description:
            "Let op: deze knop staat NIET bovenaan, maar in het slot onderaan de homepagina (onder het grote statement, tab 7). bv. “Neem contact op”.",
          type: "internationalizedArrayString",
        }),
      ],
    }),
    defineField({
      name: "showcase",
      title: "Foto's per dienst",
      description:
        "Per dienst twee foto's: één voor de grote fotogalerij net onder het eerste scherm (deel 2) en één naast de tekst van die dienst verderop (deel 4). De teksten van de dienst-rijen staan in het document van elke dienst.",
      type: "array",
      group: "showcase",
      validation: (rule) => rule.max(3),
      of: [
        defineArrayMember({
          type: "object",
          name: "homeServiceFrame",
          title: "Foto's van één dienst",
          fields: [
            defineField({
              name: "service",
              title: "Dienst",
              description: "Bij welke dienst deze foto's horen. De dienst met Volgorde 1 krijgt het middelste, grootste kader van de galerij. De volgorde van deze lijst maakt niet uit.",
              type: "reference",
              to: [{ type: "service" }],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "showcaseFigure",
              title: "Foto in de grote galerij (deel 2)",
              description: "Eén van de drie kaders in de galerij net onder het eerste scherm, die groot wordt bij het scrollen.",
              type: "filmFigure",
            }),
            defineField({
              name: "rowFigure",
              title: "Foto naast de dienst-tekst (deel 4)",
              description: "Het kader naast de tekst van deze dienst, verderop op de homepagina.",
              type: "filmFigure",
            }),
          ],
          preview: {
            // `showcaseFigure.image.image` follows the photo reference to its image
            // so the chosen scan shows as the array-item thumbnail.
            select: { name: "service.name", media: "showcaseFigure.image.image" },
            prepare({ name, media }) {
              return { title: nlValue(name) || "Dienst", subtitle: "Galerij + dienst-rij", media: media || ImageIcon };
            },
          },
        }),
      ],
    }),
    defineField({
      name: "philosophy",
      title: "Filosofie",
      description: "Deel 3: wie je bent en hoe je werkt, met je portret. Naam en beroep onder de tekst komen uit Op elke pagina → Bedrijfsgegevens.",
      type: "object",
      group: "philosophy",
      fields: [
        defineField({
          name: "pull",
          title: "Grote zin over de galerij (deel 2)",
          description:
            "Let op: verschijnt NIET in de filosofie, maar als grote zin die over de fotogalerij (deel 2) verschijnt als je scrolt. Regelafbrekingen blijven behouden.",
          type: "internationalizedArrayText",
        }),
        defineField({
          name: "overline",
          title: "Kleine regel boven de filosofie",
          description: "Kleine letters boven het blok, bv. “01 — Filosofie”. Het label in het zijmenu staat apart: Op elke pagina → Menu & labels.",
          type: "internationalizedArrayString",
        }),
        defineField({
          name: "lead",
          title: "Grote inleiding",
          description: "De grote tekst die woord per woord verschijnt, boven het portret.",
          type: "internationalizedArrayText",
        }),
        defineField({
          name: "portrait",
          title: "Portret",
          description: "Foto uit de Beeldbibliotheek in het kader links. Leeg = gestreepte plaatshouder.",
          type: "reference",
          to: [{ type: "photo" }],
        }),
        defineField({
          name: "body",
          title: "Tekst naast het portret",
          description: "De gewone tekst naast het portret, boven je naam.",
          type: "internationalizedArrayText",
        }),
        defineField({
          name: "indexOverline",
          title: "Diensten-overline (niet gebruikt)",
          description: "Wordt nergens op de site getoond.",
          type: "internationalizedArrayString",
          hidden: true,
        }),
      ],
    }),
    defineField({
      name: "gallery",
      title: "Extra galerij",
      description:
        "Deel 5: een rij extra foto's na de drie dienst-rijen, vóór het traject. Leeg = dit deel wordt niet getoond.",
      type: "array",
      group: "gallery",
      of: [defineArrayMember({ type: "filmFigure" })],
    }),
    defineField({
      name: "process",
      title: "Traject",
      description: "Deel 6: hoe een samenwerking verloopt, stap per stap. De kleine regel is ook de link “Traject” in de footer.",
      type: "object",
      group: "process",
      fields: [
        defineField({ name: "overline", title: "Kleine regel boven de titel", description: "bv. “04 — Traject”. Zonder nummer ook de link in de footer.", type: "internationalizedArrayString" }),
        defineField({ name: "title", title: "Titel", description: "Grote titel van het traject.", type: "internationalizedArrayString" }),
        defineField({ name: "note", title: "Tekst naast de titel", description: "Korte uitleg naast/onder de titel.", type: "internationalizedArrayText" }),
        defineField({
          name: "steps",
          title: "Stappen",
          description: "Eén blok per stap, van links naar rechts.",
          type: "array",
          of: [defineArrayMember({ type: "processStep" })],
          validation: (rule) => rule.min(1),
        }),
      ],
    }),
    defineField({
      name: "closing",
      title: "Slot",
      description: "Deel 7: het grote statement onderaan, vlak vóór Contact. De knop eronder staat bij Bovenaan → “Knop in het slot”.",
      type: "object",
      group: "closing",
      fields: [
        defineField({ name: "overline", title: "Kleine regel", description: "Kleine letters boven het statement.", type: "internationalizedArrayString" }),
        defineField({
          name: "statement",
          title: "Groot statement",
          description: "De grote zin die woord per woord verschijnt. Regelafbrekingen blijven behouden.",
          type: "internationalizedArrayText",
        }),
        defineField({ name: "sub", title: "Regel onder het statement", description: "Kleine regel net boven de knop.", type: "internationalizedArrayString" }),
      ],
    }),
    defineField({
      name: "seo",
      title: "Google & delen",
      description: "Hoe de homepagina in Google en bij delen (WhatsApp, Facebook) verschijnt. Leeg = de standaard uit Op elke pagina → Google & delen.",
      type: "seo",
      group: "seo",
    }),
  ],
  preview: {
    prepare() {
      return { title: "Homepagina" };
    },
  },
});
