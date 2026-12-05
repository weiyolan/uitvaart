import type { StructureResolver } from "sanity/structure";
import { CaseIcon, CogIcon, FolderIcon, CommentIcon, DocumentIcon, EnvelopeIcon, HomeIcon, ImagesIcon, InboxIcon, ProjectsIcon, SplitVerticalIcon, BillIcon } from "@sanity/icons";
import { PhotoLibraryPane } from "./components/PhotoLibraryPane";
import { ARTIST_CATEGORIES } from "../lib/artist/categories";

/* Follows the website, most-used first (see SANITY.md → "Studio UX"):
   1. Berichten — what came in (inbox), newest first; corporate requests apart
   2. Startpagina — the choice between the two websites
   3. Privé website — one item per page, in site order, then "Op elke pagina"
   4. Artist website — overzicht, categorieën, projecten per categorie
   5. Corporate website — homepagina, projecten, offerte (page order)
   5. Beeldbibliotheek (shared by both websites)
   6. Mail & berichten
   Every page is one click away; every document at most two. Each page
   document opens with a "Waar staat wat?" map of the page on top.
   All other types (including any legacy ones in the dataset) stay hidden. */

const SERVICES = [
  { slug: "uitvaart", title: "Uitvaart" },
  { slug: "portret", title: "Portret" },
  { slug: "huwelijk", title: "Huwelijk" },
];

const messageList = (S: Parameters<StructureResolver>[0], title: string, filter: string) =>
  S.documentList()
    .title(title)
    .schemaType("contactMessage")
    .filter(`_type == "contactMessage" && ${filter}`)
    .defaultOrdering([{ field: "receivedAt", direction: "desc" }]);

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Inhoud")
    .items([
      S.listItem()
        .title("Nieuwe berichten")
        .icon(InboxIcon)
        .child(messageList(S, "Nieuwe berichten", `coalesce(status, "new") == "new"`)),
      S.listItem()
        .title("Alle berichten")
        .icon(CommentIcon)
        .child(messageList(S, "Alle berichten", "true")),
      S.listItem()
        .title("Zakelijke aanvragen")
        .icon(CaseIcon)
        .child(messageList(S, "Zakelijke aanvragen", `site == "corporate"`)),
      S.divider().title("Startpagina"),
      S.listItem()
        .id("entryPage")
        .title("Keuzescherm")
        .icon(SplitVerticalIcon)
        .child(S.document().schemaType("entryPage").documentId("entryPage").title("Keuzescherm — privé of corporate")),
      S.divider().title("Privé website, per pagina"),
      S.listItem()
        .id("homePage")
        .title("Homepagina")
        .icon(HomeIcon)
        .child(S.document().schemaType("homePage").documentId("homePage").title("Homepagina")),
      ...SERVICES.map(({ slug, title }) =>
        S.listItem()
          .id(`service-${slug}`)
          .title(`Dienstpagina ${title}`)
          .icon(DocumentIcon)
          .child(S.document().schemaType("service").documentId(`service-${slug}`).title(`Dienstpagina ${title}`)),
      ),
      S.listItem()
        .id("siteSettings")
        .title("Op elke pagina")
        .icon(CogIcon)
        .child(S.document().schemaType("siteSettings").documentId("siteSettings").title("Op elke pagina — menu, contact, footer")),
      S.divider().title("Artist website"),
      S.listItem()
        .id("artistPage")
        .title("Overzicht")
        .icon(ImagesIcon)
        .child(S.document().schemaType("artistPage").documentId("artistPage").title("Artist website — overzicht")),
      S.listItem()
        .id("artistCategories")
        .title("Categorieën")
        .icon(FolderIcon)
        .child(
          S.list()
            .title("Categorieën")
            .items(
              ARTIST_CATEGORIES.map((c) =>
                S.listItem()
                  .id(`artistCategory-${c.key}`)
                  .title(c.title)
                  .icon(FolderIcon)
                  .child(S.document().schemaType("artistCategory").documentId(`artistCategory-${c.key}`).title(c.title)),
              ),
            ),
        ),
      S.listItem()
        .id("artistProjects")
        .title("Projecten")
        .icon(ProjectsIcon)
        .child(
          S.list()
            .title("Projecten (artist)")
            .items([
              ...ARTIST_CATEGORIES.map((c) =>
                S.listItem()
                  .id(`artistProjects-${c.key}`)
                  .title(c.title)
                  .icon(ProjectsIcon)
                  .child(
                    S.documentList()
                      .title(c.title)
                      .schemaType("artistProject")
                      .filter(`_type == "artistProject" && $cat in categories`)
                      .params({ cat: c.key })
                      .initialValueTemplates([S.initialValueTemplateItem("artistProject-cat", { cat: c.key })])
                      .defaultOrdering([{ field: "date", direction: "desc" }]),
                  ),
              ),
              S.divider(),
              S.listItem()
                .id("artistProjects-all")
                .title("Alle projecten")
                .child(S.documentTypeList("artistProject").title("Alle projecten").defaultOrdering([{ field: "date", direction: "desc" }])),
            ]),
        ),
      S.divider().title("Corporate website"),
      S.listItem()
        .id("corporatePage")
        .title("Homepagina")
        .icon(CaseIcon)
        .child(S.document().schemaType("corporatePage").documentId("corporatePage").title("Corporate homepagina")),
      S.listItem()
        .id("corporateCases")
        .title("Projecten")
        .icon(ProjectsIcon)
        .child(
          S.documentTypeList("corporateCase")
            .title("Projecten")
            .defaultOrdering([{ field: "order", direction: "asc" }]),
        ),
      S.listItem()
        .id("corporateQuote")
        .title("Offerte-instellingen")
        .icon(BillIcon)
        .child(S.document().schemaType("corporateQuote").documentId("corporateQuote").title("Offerte-instellingen — prijzen en teksten")),
      S.divider().title("Beelden"),
      S.listItem()
        .title("Beeldbibliotheek")
        .icon(ImagesIcon)
        .child(
          // Custom gallery pane (multi-upload, bulk select/delete). Clicking a
          // tile resolves to the standard photo form via this child resolver.
          S.component(PhotoLibraryPane)
            .id("photoLibrary")
            .title("Beeldbibliotheek")
            .child((documentId) => S.document().documentId(documentId).schemaType("photo"))
            .canHandleIntent(
              (intent, params) =>
                ["create", "edit"].includes(intent) && params?.type === "photo",
            ),
        ),
      S.divider().title("Instellingen"),
      S.listItem()
        .id("mailSettings")
        .title("Mail & berichten")
        .icon(EnvelopeIcon)
        .child(S.document().schemaType("mailSettings").documentId("mailSettings").title("Mail & berichten")),
    ]);
