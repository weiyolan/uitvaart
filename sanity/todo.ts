import { SITE_TYPES } from "./sites";

/* "Te doen": what still needs work, as filtered lists in the structure
   (sanity/structure.ts) and as counts on the dashboard (components/Dashboard.tsx).
   One definition for both, so a count always matches its list. Both evaluate
   the filters in the "drafts" perspective, like the Studio's document lists. */

const has = (field: string, lang: string) => `defined(${field}[language == "${lang}"][0].value)`;
/* `field` has text in some language but not in all of `langs`. */
const missing = (field: string, langs: string[]) => `(defined(${field}) && count(${field}) > 0 && !(${langs.map((l) => has(field, l)).join(" && ")}))`;

export const EDITABLE_TYPES = [...SITE_TYPES, "entryPage", "photo", "mailSettings"];

export type Todo = { id: string; title: string; hint: string; type?: string; filter: string; params?: Record<string, unknown> };

export const TODOS: Todo[] = [
  {
    id: "todo-drafts",
    title: "Niet gepubliceerd",
    hint: "Wijzigingen die nog niet op de site staan: open en klik Publiceren.",
    // Lists and counts run in the "drafts" perspective (draft overlaid on published):
    // there `_id` is the published id and `_originalId` says it came from a draft.
    filter: `_originalId in path("drafts.**") && _type in $types`,
    params: { types: EDITABLE_TYPES },
  },
  {
    id: "todo-alt",
    title: "Foto's zonder alt-tekst",
    hint: "Geen alt-tekst in geen enkele taal (Google, schermlezers). Sneller per project: open het project → ⋯ → Alt-tekst voor alle foto's.",
    type: "photo",
    filter: `_type == "photo" && count(coalesce(alt, [])[defined(value) && value != ""]) == 0`,
  },
  {
    id: "todo-unused",
    title: "Ongebruikte foto's",
    hint: "Staan op geen enkele pagina. Gebruiken of verwijderen (Beeldbibliotheek).",
    type: "photo",
    filter: `_type == "photo" && count(*[references(^._id)]) == 0`,
  },
  {
    id: "todo-cases",
    title: "Corporate projecten zonder (hoofd)foto",
    hint: "Zonder foto's toont de kaart “Images to add”; zonder hoofdfoto wordt de eerste foto gebruikt.",
    type: "corporateCase",
    filter: `_type == "corporateCase" && (!defined(cover) || count(coalesce(photos, [])) == 0)`,
  },
  {
    id: "todo-i18n",
    title: "Vertalingen ontbreken",
    hint: "Projecten zonder NL/EN/FR-tekst en foto's met alt-tekst in maar één van NL/EN. Pagina's: zie de balk “Waar staat wat?”.",
    filter: [
      `(_type == "corporateCase" && (${missing("title", ["nl", "en", "fr"])} || ${missing("description", ["nl", "en", "fr"])}))`,
      `(_type == "artistProject" && (${missing("description", ["nl", "en", "fr"])} || ${missing("location", ["nl", "en", "fr"])}))`,
      `(_type == "photo" && ${missing("alt", ["nl", "en"])})`,
    ].join(" || "),
  },
];
