import type { StructureResolver } from "sanity/structure";
import { CogIcon, CommentIcon, DocumentIcon, EnvelopeIcon, HomeIcon, ImagesIcon, InboxIcon } from "@sanity/icons";
import { PhotoLibraryPane } from "./components/PhotoLibraryPane";

/* Follows the website, most-used first (see SANITY.md → "Studio UX"):
   1. Berichten — what came in (inbox), newest first
   2. Website   — one item per page, in site order: Homepagina, the three
                  Dienstpagina's, then "Op elke pagina" (menu, contact, footer)
   3. Beeldbibliotheek
   4. Mail & berichten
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
      S.divider().title("Website, per pagina"),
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
