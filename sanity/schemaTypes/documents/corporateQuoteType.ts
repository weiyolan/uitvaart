import { defineArrayMember, defineField, defineType } from "sanity";
import { BillIcon, CheckmarkCircleIcon, CommentIcon, ControlsIcon, DocumentTextIcon, ImageIcon, TagIcon, TextIcon } from "@sanity/icons";
import { enValue } from "../utils";
import { QUOTE_DEFAULTS, budgetField } from "../../../components/corporate/content/quote";
import { OPTION_LABELS, optionTextDefaults } from "../../../components/corporate/content/quote-from-sanity";
import { QUOTE_UI_DEFAULTS } from "../../../components/corporate/content/ui";
import { textsField } from "../corporate-texts";
import { CorporateQuoteOverviewInput } from "../../components/overviews";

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
const O = optionTextDefaults();
/** Texts of one option list ("Knop · “Photo”" …), one box per option. */
const options = (name: keyof typeof O, title: string, description: string, group: string) =>
  textsField(name, { title, description, group, defaults: O[name] as object, labels: OPTION_LABELS });


export const corporateQuoteType = defineType({
  name: "corporateQuote",
  title: "Offerte-instellingen",
  type: "document",
  icon: BillIcon,
  components: { input: CorporateQuoteOverviewInput },
  groups: [
    // In the order the visitor meets them: the block on the page, then steps 1 → 4, then the ticket.
    { name: "teaser", title: "1. Blok op de pagina", icon: TextIcon, default: true },
    { name: "events", title: "2. Stap 1 · jij & het event", icon: ControlsIcon },
    { name: "scope", title: "3. Stap 2 · wat", icon: ImageIcon },
    { name: "speed", title: "4. Stap 3 · hoe snel", icon: CheckmarkCircleIcon },
    { name: "faq", title: "5. Stap 4 · gebruik", icon: CommentIcon },
    { name: "ticket", title: "6. Ticket & verzonden", icon: DocumentTextIcon },
    { name: "prices", title: "Prijzen", icon: TagIcon },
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
      group: "teaser",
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
    textsField("teaserTexts", {
      title: "Kleine teksten — blok op de pagina",
      description: "De tekst onder de titel, de vragen (event, gasten, budget), “Your preferences” en het bonnetje “saved draft”. De titel zelf staat bij Corporate homepagina → 6. Offerte.",
      group: "teaser",
      defaults: QUOTE_UI_DEFAULTS.teaser,
    }),
    textsField("builderTexts", {
      title: "Teksten van de offertemaker",
      description: "Titels en uitleg van stap 1–4, de vragen en hun foutmeldingen, de knoppen onderaan en de tekst na het versturen.",
      group: "events",
      defaults: QUOTE_UI_DEFAULTS.builder,
    }),
    options("medium", "Medium", "Foto / Video / Foto & video bovenaan stap 2.", "scope"),
    options("extras", "Wat je zoekt & extra’s", "De keuzes in stap 2. “In ticket & mail” is het antwoord zoals het in het ticket en in je mail staat.", "scope"),
    options("info", "Voorbeeldkaartjes (ⓘ)", "Het kaartje dat opent met de ⓘ naast een keuze: titel en tekst. De foto kies je hieronder.", "scope"),
    defineField({
      name: "infoPhotos",
      title: "Voorbeeldkaartjes — foto’s",
      description: "De foto op elk ⓘ-kaartje (“Example from a past event”). Kies bij voorkeur een foto uit een project. Leeg = de foto uit het ontwerp.",
      type: "object",
      group: "scope",
      options: { collapsible: true, collapsed: true },
      fields: Object.entries(Q.info).map(([k, i]) => defineField({ name: k, title: i.t, type: "reference", to: [{ type: "photo" }] })),
    }),
    options("rush", "Hero rushes", "De twee pakketten foto’s dezelfde avond.", "speed"),
    options("speed", "Levering", "Wanneer de volledige galerij klaar is. De toeslag zelf staat bij Prijzen.", "speed"),
    options("lic", "Licenties", "De vier keuzes op de schuifregelaar van stap 4. De percentages staan bij Prijzen.", "faq"),
    options("licInfo", "Licenties — uitlegkaartje", "Het kaartje onder de schuifregelaar.", "faq"),
    options("credit", "Naamsvermelding", "Met of zonder “© Milo Weiler”.", "faq"),
    options("creditInfo", "Naamsvermelding — kaartje “met”", "Het kaartje als de foto’s met naamsvermelding verschijnen.", "faq"),
    options("waiverInfo", "Naamsvermelding — kaartje “zonder”", "Het kaartje als de klant zonder naamsvermelding publiceert.", "faq"),
    options("doneSteps", "Na het versturen — de drie stappen", "De lijst “wat gebeurt er nu” na het versturen.", "ticket"),
    textsField("ticketTexts", {
      title: "Het ticket",
      description: "De vaste regels op het ticket (kop, legende, budgetcheck). BTW-nummer en telefoon komen uit Op elke pagina → Bedrijfsgegevens; de prijs van hero rushes uit Prijzen.",
      group: "ticket",
      defaults: QUOTE_UI_DEFAULTS.ticket,
    }),
  ],
  preview: { prepare: () => ({ title: "Offerte-instellingen" }) },
});
