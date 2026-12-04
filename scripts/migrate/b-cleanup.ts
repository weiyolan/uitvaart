/* Unsets Sanity paths that the schema no longer has (interface labels moved to lib/ui-strings,
 * plus older leftovers). Idempotent; only paths that actually hold content are touched.
 * Usage: migrate:b-cleanup [--dry | --apply]   (default --dry)
 * Needs SANITY_API_WRITE_TOKEN for --apply (and to see drafts.*; --dry without token = published only). */
import { createClient } from "@sanity/client";
import { MENU_DEFAULTS } from "../../components/corporate/content/menu";
import { QUOTE_DEFAULTS, budgetField } from "../../components/corporate/content/quote";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "daxfkv44";
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_API_WRITE_TOKEN;
const apply = process.argv.includes("--apply");

if (apply && !token) {
  console.error("Refusing --apply: SANITY_API_WRITE_TOKEN is not set.");
  process.exit(1);
}

const client = createClient({ projectId, dataset, apiVersion: "2026-06-01", useCdn: false, token });

type Doc = Record<string, unknown> & { _id: string; _type: string };

const NAV_UI = "railWork railServices railProcess serviceCta themeLabel spBack navWhy navPiece spPopular spAsk spCross navHow navPackages navFaq".split(" ");
const FOOTER = ["navTitle", "contactTitle", "legalTitle", "vatLabel"];
const FORM = "backLabel nextLabel progressLabel requiredError emailError reviewLabel reviewTitle submitLabel submittingLabel consentLabel errorBody".split(" ");
const QUOTE_TEXTS = ["teaserTexts", "builderTexts", "ticketTexts"];

// Keys still present in the schema (everything else under these parents is an orphan).
const SERVICE_PAGE_KEEP: Record<string, string[]> = {
  head: ["overline", "titleLine1", "titleLine2", "sub", "fig"],
  why: ["overline", "lead", "paragraphs", "pull", "fig"],
  piece: ["overline", "title", "body", "specs", "resultLabel", "resultValue", "fig"],
};
const BUDGET_KEEP = new Set(QUOTE_DEFAULTS.budgetBrackets.map((b) => budgetField(b.key)));
const MENU_KEEP = new Set<string>(MENU_DEFAULTS.items.map((m) => m.id));

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const has = (v: unknown) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0);
/** Sanity path segment: plain identifiers dotted, anything else as ["key"]. */
const seg = (k: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : `["${k.replace(/"/g, '\\"')}"]`);
const join = (...ks: string[]) => ks.map((k, i) => (i && !k.startsWith("[") && !seg(k).startsWith("[") ? "." : "") + seg(k)).join("");

function pathsFor(d: Doc): string[] {
  const out: string[] = [];
  const add = (parent: unknown, parentPath: string[], keys: string[]) => {
    if (!isObj(parent)) return;
    for (const k of keys) if (has(parent[k])) out.push(join(...parentPath, k));
  };
  if (d._type === "siteSettings") {
    if (has(d.nav)) out.push("nav");
    add(d.ui, ["ui"], NAV_UI);
    add(d.footer, ["footer"], FOOTER);
  } else if (d._type === "service") {
    add(d.contactForm, ["contactForm"], FORM);
    add(d.landing, ["landing"], ["figures"]);
    const page = d.page;
    if (isObj(page))
      for (const [sec, keep] of Object.entries(SERVICE_PAGE_KEEP))
        if (isObj(page[sec])) add(page[sec], ["page", sec], Object.keys(page[sec] as object).filter((k) => !keep.includes(k)));
  } else if (d._type === "corporatePage") {
    for (const k of Object.keys(d)) if (k.endsWith("Texts") && has(d[k])) out.push(k);
    if (isObj(d.menu))
      for (const [id, m] of Object.entries(d.menu)) {
        if (!MENU_KEEP.has(id)) {
          if (has(m)) out.push(join("menu", id));
        } else if (isObj(m) && has(m.label)) out.push(join("menu", id, "label"));
      }
  } else if (d._type === "corporateQuote") {
    for (const k of QUOTE_TEXTS) if (has(d[k])) out.push(k);
    if (isObj(d.budgets))
      for (const k of Object.keys(d.budgets)) if (k.startsWith("b_") && !BUDGET_KEEP.has(k) && has(d.budgets[k])) out.push(join("budgets", k));
  }
  return out;
}

async function main() {
  console.log(`${apply ? "APPLY" : "DRY RUN"} on ${projectId}/${dataset}`);
  if (!token) console.log("(no token: querying the public API, published documents only; drafts.* / versions.* are not visible)");
  const docs = await client.fetch<Doc[]>(
    `*[_type in ["siteSettings","service","corporatePage","corporateQuote"]]`,
    {},
    token ? { perspective: "raw" } : {},
  );
  const plan = docs.map((d) => ({ id: d._id, paths: pathsFor(d) })).filter((p) => p.paths.length);
  for (const p of plan) console.log(`${p.id}\n${p.paths.map((x) => `  - ${x}`).join("\n")}`);
  const total = plan.reduce((n, p) => n + p.paths.length, 0);
  console.log(`\n${plan.length} document(s), ${total} path(s) to unset (${docs.length} scanned).`);
  if (!apply || !plan.length) return;
  const tx = plan.reduce((t, p) => t.patch(p.id, { unset: p.paths }), client.transaction());
  await tx.commit({ visibility: "async" });
  console.log("Committed.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
