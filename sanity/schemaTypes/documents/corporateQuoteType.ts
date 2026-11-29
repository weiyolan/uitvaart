import { defineArrayMember, defineField, defineType } from "sanity";
import { BillIcon, CheckmarkCircleIcon, CommentIcon, ControlsIcon, TagIcon, TextIcon } from "@sanity/icons";
import { enValue } from "../utils";
import { QUOTE_DEFAULTS, budgetField } from "../../../components/corporate/content/quote";

/* Singleton (_id: "corporateQuote") — "Offerte-instellingen": the prices and
   the texts of the quote builder on the corporate site. The options themselves
   (which choices exist) are fixed in code because the price calculation uses
   them; here you set their prices and wording. Empty = the design's value. */

const str = (name: string, title: string, description?: string) => defineField({ name, title, description, type: "internationalizedArrayString" });
const txt = (name: string, title: string, description?: string) => defineField({ name, title, description, type: "internationalizedArrayText" });
const eur = (name: string, title: string, description: string) =>
  defineField({ name, title, description, type: "number", validation: (r) => r.min(0) });
const pct = (name: string, title: string, description: string) =>
  defineField({ name, title, description, type: "number", validation: (r) => r.min(0).max(300).integer() });

const Q = QUOTE_DEFAULTS;


export const corporateQuoteType = defineType({
  name: "corporateQuote",
  title: "Offerte-instellingen",
  type: "document",
  icon: BillIcon,
  groups: [
    { name: "prices", title: "Prijzen", icon: TagIcon, default: true },
    { name: "events", title: "Soorten event", icon: ControlsIcon },
    { name: "teaser", title: "Blok “Build your quote”", icon: TextIcon },
    { name: "included", title: "Altijd inbegrepen", icon: CheckmarkCircleIcon },
    { name: "faq", title: "Goed om te weten", icon: CommentIcon },
  ],
  fields: [
    defineField({
      name: "prices",
      title: "Prijzen",
      description: "Bedragen in euro, excl. btw. De offerte rekent hiermee; de bedragen op de kaartjes (bv. “+€300”) passen zich aan.",
      type: "object",
      group: "prices",
      fields: [
        eur("dayRate", "Dagprijs", `Fotografie, per dag. Ontwerp: €${Q.pricing.dayRate}.`),
        eur("material", "Materiaal & verwerking", `Vast bedrag per opdracht. Ontwerp: €${Q.pricing.material}.`),
        eur("rushPerDay", "Hero rushes, per dag", `Selectie dezelfde avond. Ontwerp: €${Q.pricing.rushPerDay}.`),
        ...Q.speed
          .filter((s) => s.price > 0)
          .map((s) => eur(`speed_${s.key}`, `Levering · ${s.label}`, `Toeslag. Ontwerp: €${s.price}.`)),
        defineField({
          name: "maxDays",
          title: "Maximum aantal dagen",
          description: `In de dagenteller. Ontwerp: ${Q.pricing.maxDays}.`,
          type: "number",
          validation: (r) => r.min(1).max(30).integer(),
        }),
      ],
    }),
    defineField({
      name: "licences",
      title: "Licenties (toeslag in %)",
      description: "Toeslag op het totaal per gebruik, en de toeslag om zonder naamsvermelding te publiceren.",
      type: "object",
      group: "prices",
      fields: Q.lic.flatMap((l) => [
        pct(`${l.key}_factor`, `${l.title} · toeslag`, `Ontwerp: ${Math.round(l.factor * 100)}%.`),
        pct(`${l.key}_waiver`, `${l.title} · zonder naamsvermelding`, `Ontwerp: ${Math.round(l.waiver * 100)}%.`),
      ]),
    }),
    defineField({
      name: "budgets",
      title: "Budgetschijven",
      description: "Het budget dat de klant kiest, en tot welk bedrag die schijf loopt (voor de inschatting “past binnen je budget”).",
      type: "object",
      group: "prices",
      fields: Q.budgetBrackets.map((b) =>
        defineField({
          name: budgetField(b.key),
          title: b.value,
          type: "object",
          options: { collapsible: true, collapsed: true },
          fields: [str("label", "Naam", `bv. “${b.value}”.`), eur("max", "Tot (euro)", b.max >= 1e9 ? "Leeg = geen bovengrens." : `Ontwerp: €${b.max}.`)],
        }),
      ),
    }),
    defineField({
      name: "events",
      title: "Soorten event",
      description: "De keuzes in stap 1. Leeg = de naam uit het ontwerp.",
      type: "object",
      group: "events",
      fields: Q.eventTypes.map((e) => str(e.key, e.value, `bv. “${e.value}”.`)),
    }),
    defineField({
      name: "teaser",
      title: "Blok “Build your quote”",
      description: "De drie tabbladen (Coverage, Turnaround, Usage) met hun kaartjes. Leeg = de tekst uit het ontwerp.",
      type: "object",
      group: "teaser",
      fields: Q.teaser.groups.map((g) =>
        defineField({
          name: g.key,
          title: g.tab,
          type: "object",
          options: { collapsible: true, collapsed: true },
          fields: [
            str("tab", "Tabblad", `bv. “${g.tab}”.`),
            str("title", "Titel", `bv. “${g.title[0]}*${g.title[1]}*”. Het deel tussen *sterretjes* krijgt het accent.`),
            str("includedTitle", "Inbegrepen · titel", `bv. “${g.included.title}”.`),
            txt("includedText", "Inbegrepen · tekst", `bv. “${g.included.text}”.`),
            ...g.cards.flatMap((c) => [str(`${c.pre}_title`, `${c.title} · titel`), txt(`${c.pre}_text`, `${c.title} · tekst`, `bv. “${c.text}”.`)]),
          ],
        }),
      ),
    }),
    defineField({
      name: "alwaysIncluded",
      title: "Altijd inbegrepen",
      description: "De korte lijst onder de tabbladen. Leeg = de lijst uit het ontwerp.",
      type: "array",
      group: "included",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateIncluded",
          fields: [str("text", "Tekst")],
          preview: { select: { t: "text" }, prepare: ({ t }) => ({ title: enValue(t) || "—" }) },
        }),
      ],
    }),
    defineField({
      name: "knowledge",
      title: "Goed om te weten",
      description: "Vragen en antwoorden bij de licenties (stap 4). Leeg = de vragen uit het ontwerp.",
      type: "array",
      group: "faq",
      of: [
        defineArrayMember({
          type: "object",
          name: "corporateQuoteFaq",
          fields: [str("q", "Vraag"), txt("a", "Antwoord")],
          preview: { select: { q: "q" }, prepare: ({ q }) => ({ title: enValue(q) || "—" }) },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Offerte-instellingen" }) },
});
