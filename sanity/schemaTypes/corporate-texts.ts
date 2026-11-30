import { defineField, type FieldDefinition } from "sanity";
import { editable, itemField } from "../../components/corporate/content/ui";

/* Studio fields generated from the site's own default texts
   (components/corporate/content/ui.ts): one field per text, titled with the
   text as it appears on the site, so editors find it by what they see.
   Empty = the default. Read back by `textsFrom` (same file as the defaults). */

const NAMES: Record<string, string> = {
  tabs: "Feiten bovenaan",
  views: "Weergaven",
  bar: "Uitleg onderaan",
  meta: "Gegevens",
  sh: "Stappen (gsm)",
  prefRows: "Rijen van “Your preferences”",
  tray: "Bonnetje “saved draft”",
  inclRows: "Altijd inbegrepen",
  empty: "Als er nog niets bewaard is",
  foot: "Onderaan",
  steps: "Stappen bovenaan",
  s1: "Stap 1",
  s2: "Stap 2",
  s3: "Stap 3",
  s4: "Stap 4",
  grp: "Kopjes",
  f: "Vragen en velden",
  wt: "Zonder naamsvermelding (uitleg)",
  done: "Na het versturen",
  withCredit: "Met naamsvermelding",
  without: "Zonder naamsvermelding",
  dim: "Kopregels",
  key: "Legende",
  verdict: "Budgetcheck",
  h: "Titel",
  eventTitle: "Titel “What kind of event is it?”",
  scaleTitle: "Titel “Guests and budget”",
};

const short = (s: string) => {
  const t = s.trim();
  return t.length > 48 ? t.slice(0, 46).trimEnd() + "…" : t;
};
const firstText = (v: unknown): string | undefined => {
  if (typeof v === "string") return editable(v) ? v : undefined;
  for (const x of Array.isArray(v) ? v : Object.values(v as object)) {
    const t = firstText(x);
    if (t) return t;
  }
  return undefined;
};
const hasText = (v: unknown) => firstText(v) !== undefined;

type Labels = Record<string, string>;

function field(name: string, v: unknown, labels: Labels = {}): FieldDefinition | null {
  if (typeof v === "string") {
    if (!editable(v)) return null;
    const vars = v.match(/\{\w+\}/g);
    const description = `Leeg = “${v.trim()}”.${vars ? ` Laat ${vars.join(", ")} staan: daar komt het getal of de naam.` : ""}`;
    const title = labels[name] ? `${labels[name]} · “${short(v)}”` : `“${short(v)}”`;
    return defineField({ name, title, description, type: v.length > 80 ? "internationalizedArrayText" : "internationalizedArrayString" });
  }
  if (!hasText(v)) return null;
  const fields = (Array.isArray(v) ? v.map((x, i) => field(itemField(i), x, labels)) : Object.entries(v as object).map(([k, x]) => field(k, x, labels))).filter(
    (f): f is FieldDefinition => !!f,
  );
  const title = NAMES[name] ?? `“${short(firstText(v)!)}” …`;
  return defineField({ name, title, type: "object", options: { collapsible: true, collapsed: true }, fields });
}

/** A collapsed box "Kleine teksten" with a field per default text of `defaults`. */
export function textsField(name: string, opts: { title?: string; description: string; group: string; defaults: object; labels?: Labels; collapsed?: boolean }) {
  const d = opts.defaults;
  const fields = (Array.isArray(d) ? d.map((x, i) => field(itemField(i), x, opts.labels)) : Object.entries(d).map(([k, x]) => field(k, x, opts.labels)))
    .filter((f): f is FieldDefinition => !!f);
  return defineField({
    name,
    title: opts.title ?? "Kleine teksten",
    description: `${opts.description} Elk veld heet zoals de tekst nu op de site staat. Leeg = die tekst.`,
    type: "object",
    group: opts.group,
    options: { collapsible: true, collapsed: opts.collapsed ?? true },
    fields,
  });
}
