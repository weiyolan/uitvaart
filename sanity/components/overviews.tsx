"use client";

import {
  BasketIcon,
  BlockquoteIcon,
  CaseIcon,
  CommentIcon,
  DocumentIcon,
  EnvelopeIcon,
  HelpCircleIcon,
  HomeIcon,
  ImageIcon,
  ImagesIcon,
  LinkIcon,
  MenuIcon,
  OlistIcon,
  PackageIcon,
  SearchIcon,
  StarIcon,
  ThListIcon,
  UserIcon,
} from "@sanity/icons";
import { HOME, SERVICES, SETTINGS, list, overviewInput, photo, text, there, type DocRef, type Section } from "./PageOverview";

/* The website, page by page, from top to bottom: which field fills which part.
   Keep in sync with components/landing/LandingApp.tsx and
   components/service/ServicePageApp.tsx (section order) and sanity/lib/queries.ts. */

const footer: Section = {
  title: "Footer",
  icon: ThListIcon,
  where: "Helemaal onderaan elke pagina: naam + zin, links, contact, BTW/bank, copyright.",
  spots: [
    there("Zin onder de naam", SETTINGS, "footer.tagline"),
    there("Links", SETTINGS, "nav.uitvaart"),
    there("Contact & BTW", SETTINGS, "business.phoneDisplay"),
    there("Copyright", SETTINGS, "footer.rights"),
  ],
};

const seo = (fallback: string): Section => ({
  title: "Google & delen",
  icon: SearchIcon,
  optional: true,
  where: `Niet zichtbaar op de pagina: hoe ze in Google en bij delen (WhatsApp, Facebook) verschijnt. Leeg = ${fallback}.`,
  spots: [text("Titel in Google", "seo.metaTitle"), text("Beschrijving", "seo.metaDescription"), photo("Foto bij delen", "seo.ogImage")],
});

/* ---------- Homepagina (/nl/prive) ---------- */

const HOME_SECTIONS: Section[] = [
  {
    title: "Bovenbalk & zijmenu",
    icon: MenuIcon,
    where: "Logo, talen en licht/donker bovenaan; het zijmenu dat meescrolt. Labels gelden voor de hele site.",
    spots: [
      there("Zijmenu: Werk", SETTINGS, "ui.railWork"),
      there("Filosofie", SETTINGS, "nav.filosofie"),
      there("Diensten", SETTINGS, "ui.railServices"),
      there("Traject", SETTINGS, "ui.railProcess"),
      there("Contact", SETTINGS, "nav.contact"),
    ],
  },
  {
    title: "1. Eerste scherm",
    icon: StarIcon,
    where: "Het eerste wat je ziet: kleine regel, grote titel op twee regels, tekst, scroll-hint.",
    spots: [
      text("Kleine regel", "hero.overline"),
      text("Titel regel 1", "hero.titleLine1"),
      text("Titel regel 2", "hero.titleLine2"),
      text("Tekst", "hero.sub"),
      text("Scroll-hint", "hero.cue"),
    ],
  },
  {
    title: "2. Fotogalerij",
    icon: ImagesIcon,
    where: "Drie foto's naast elkaar; de middelste wordt groot bij het scrollen en er verschijnt een grote zin over. Daaronder de namen van de diensten.",
    spots: [
      there("Kleine regel", SETTINGS, "ui.showcaseHeading"),
      list("3 foto's", "showcase"),
      text("Grote zin over de foto's", "philosophy.pull"),
      ...SERVICES.map((s) => there(`Naam ${s.title}`, s, "name")),
    ],
  },
  {
    title: "3. Filosofie",
    icon: UserIcon,
    where: "Wie je bent: grote inleiding, je portret, tekst en je naam + beroep.",
    spots: [
      text("Kleine regel", "philosophy.overline"),
      text("Grote inleiding", "philosophy.lead"),
      photo("Portret", "philosophy.portrait"),
      text("Tekst", "philosophy.body"),
      there("Naam & beroep", SETTINGS, "business.siteName"),
    ],
  },
  {
    title: "4. Dienst-rijen",
    icon: LinkIcon,
    where: "Drie rijen onder elkaar (Uitvaart, Portret, Huwelijk): tekst links, foto rechts, knop naar de dienstpagina. De teksten staan in het document van elke dienst.",
    spots: [
      ...SERVICES.map((s) => there(`Tekst ${s.title}`, s, "landing.title")),
      list("Foto's", "showcase"),
      there("Knop", SETTINGS, "ui.serviceCta"),
    ],
  },
  {
    title: "5. Extra galerij",
    icon: ImageIcon,
    optional: true,
    where: "Een rij extra foto's na de dienst-rijen. Leeg = dit deel wordt niet getoond.",
    spots: [list("Foto's", "gallery")],
  },
  {
    title: "6. Traject",
    icon: OlistIcon,
    where: "Hoe een samenwerking verloopt: titel, tekst en de stappen naast elkaar.",
    spots: [text("Kleine regel", "process.overline"), text("Titel", "process.title"), text("Tekst", "process.note"), list("Stappen", "process.steps")],
  },
  {
    title: "7. Slot",
    icon: BlockquoteIcon,
    where: "Het grote statement onderaan, met een regel en een knop eronder.",
    spots: [
      text("Kleine regel", "closing.overline"),
      text("Statement", "closing.statement"),
      text("Regel eronder", "closing.sub"),
      text("Knop", "hero.cta"),
    ],
  },
  {
    title: "8. Contact",
    icon: CommentIcon,
    where: "Titel, tekst, knoppen Bel/Mail en de lijst telefoon/e-mail/adres/Instagram. Geldt voor de hele site.",
    spots: [
      there("Titel & tekst", SETTINGS, "contactSection.title"),
      there("Knoppen", SETTINGS, "contactSection.callBtn"),
      there("Nummer, e-mail, adres", SETTINGS, "business.phoneDisplay"),
    ],
  },
  footer,
  seo("de standaard uit Op elke pagina"),
];

/* ---------- Dienstpagina (/nl/diensten/<slug>) ---------- */

const serviceSections = (doc: Record<string, unknown>): Section[] => {
  const id = String(doc._id ?? "").replace(/^drafts\./, "");
  const others = SERVICES.filter((s) => s.id !== id);
  return [
    {
      title: "Bovenbalk",
      icon: MenuIcon,
      where: "Terug-link linksboven, talen en licht/donker. Geldt voor alle diensten.",
      spots: [there("Terug-link", SETTINGS, "ui.spBack")],
    },
    {
      title: "1. Eerste scherm",
      icon: StarIcon,
      where: "Klein label, grote titel op twee regels, tekst en de grote foto. De opmaak kies je zelf.",
      spots: [
        text("Klein label", "page.crumb"),
        text("Opmaak", "page.heroVariant"),
        text("Kleine regel", "page.head.overline"),
        text("Titel regel 1", "page.head.titleLine1"),
        text("Titel regel 2", "page.head.titleLine2"),
        text("Tekst", "page.head.sub"),
        photo("Grote foto", "page.head.fig.image"),
      ],
    },
    {
      title: "2. Waarom",
      icon: BlockquoteIcon,
      where: "Waarom deze dienst: inleiding, alinea's, een groot citaat en een foto.",
      spots: [
        text("Kleine regel", "page.why.overline"),
        text("Inleiding", "page.why.lead"),
        list("Alinea's", "page.why.paragraphs"),
        text("Citaat", "page.why.pull"),
        photo("Foto", "page.why.fig.image"),
      ],
    },
    {
      title: "3. Werkwijze",
      icon: OlistIcon,
      where: "Hoe het verloopt: titel, tekst en de stappen.",
      spots: [text("Kleine regel", "page.how.overline"), text("Titel", "page.how.title"), text("Tekst", "page.how.note"), list("Stappen", "page.how.steps")],
    },
    {
      title: "4. Het stuk",
      icon: PackageIcon,
      where: "Wat de klant krijgt: foto met label, titel, tekst en een genummerde lijst kenmerken.",
      spots: [
        text("Kleine regel", "page.piece.overline"),
        text("Titel", "page.piece.title"),
        text("Tekst", "page.piece.body"),
        list("Kenmerken", "page.piece.specs"),
        text("Label op foto", "page.piece.resultValue"),
        photo("Foto", "page.piece.fig.image"),
      ],
    },
    {
      title: "5. Galerij",
      icon: ImagesIcon,
      where: "Vier foto's: A, B, C zijn de foto's van Eerste scherm, Waarom en Het stuk; D kies je apart. Titel en tekst gelden voor alle diensten.",
      spots: [
        there("Titel & tekst", SETTINGS, "ui.spGalleryTitle"),
        photo("Kader D", "page.galleryImage"),
        there("Onderschriften", SETTINGS, "ui.navWhy"),
      ],
    },
    {
      title: "6. Formules",
      icon: BasketIcon,
      where: "De formules als kaarten met prijs en knop; eventueel een optie (leren boek) en een nota eronder.",
      spots: [
        text("Kleine regel", "page.packages.overline"),
        text("Titel", "page.packages.title"),
        text("Tekst", "page.packages.note"),
        list("Formules", "page.packages.items"),
        text("Prijs", "page.packages.priceNote"),
        there("Badge & knop", SETTINGS, "ui.spPopular"),
      ],
    },
    {
      title: "7. Vragen",
      icon: HelpCircleIcon,
      where: "Veelgestelde vragen om open te klappen (ook in Google).",
      spots: [text("Kleine regel", "page.faq.overline"), text("Titel", "page.faq.title"), list("Vragen", "page.faq.items")],
    },
    {
      title: "8. Aanvraag",
      icon: EnvelopeIcon,
      optional: true,
      where: "Onderaan: titel, tekst, het formulier (één vraag per scherm) en de knoppen Bel/Mail. Leeg = de standaardvragen en -teksten.",
      spots: [
        text("Kleine regel", "contactForm.overline"),
        text("Titel", "contactForm.title"),
        text("Tekst", "contactForm.intro"),
        list("Vragen", "contactForm.steps"),
        text("Knoppen in het formulier", "contactForm.nextLabel"),
        there("Bel / Mail", SETTINGS, "contactSection.callBtn"),
      ],
    },
    {
      title: "9. Andere diensten",
      icon: LinkIcon,
      where: "Twee kaartjes naar de andere diensten. Elk kaartje komt uit het document van die dienst (tab “Kaartje bij andere diensten”).",
      spots: [there("Kleine regel", SETTINGS, "ui.spCross"), ...others.map((s) => there(`Kaartje ${s.title}`, s, "note"))],
    },
    footer,
    {
      title: "Elders: rij op de homepagina",
      icon: HomeIcon,
      where: "Niet op deze pagina, maar de rij van deze dienst op de homepagina (deel 4). De foto ernaast staat in de Homepagina.",
      spots: [
        text("Klein label", "landing.kicker"),
        text("Grote naam", "landing.title"),
        text("Tekst", "landing.why"),
        list("Kenmerken", "landing.specs"),
        text("Label op foto", "landing.resultValue"),
        there("Foto", HOME, "showcase"),
      ],
    },
    {
      title: "Elders: kaartje bij de andere diensten",
      icon: DocumentIcon,
      where: "Niet op deze pagina, maar onderaan de twee andere dienstpagina's.",
      spots: [text("Nummer", "number"), text("Naam", "name"), text("Korte zin", "note"), photo("Foto", "indexImage"), text("Label in kader", "indexFigLabel")],
    },
    seo("titel en tekst van het eerste scherm"),
  ];
};

/* ---------- Op elke pagina (siteSettings) ---------- */

const SETTINGS_SECTIONS: Section[] = [
  {
    title: "Bovenbalk",
    icon: MenuIcon,
    where: "Bovenaan elke pagina.",
    spots: [text("Knop licht/donker", "ui.themeLabel"), text("Dienstpagina: terug-link", "ui.spBack")],
  },
  {
    title: "Homepagina: zijmenu",
    icon: MenuIcon,
    where: "Het zijmenu op de homepagina, van boven naar onder.",
    spots: [
      text("Werk", "ui.railWork"),
      text("Filosofie", "nav.filosofie"),
      text("Diensten", "ui.railServices"),
      text("Traject", "ui.railProcess"),
      text("Contact", "nav.contact"),
    ],
  },
  {
    title: "Homepagina: galerij & dienst-rijen",
    icon: HomeIcon,
    where: "Kleine regel boven de fotogalerij (deel 2) en de knop in elke dienst-rij (deel 4).",
    spots: [text("Kleine regel galerij", "ui.showcaseHeading"), text("Knop dienst-rij", "ui.serviceCta")],
  },
  {
    title: "Homepagina: contact",
    icon: CommentIcon,
    where: "Deel 8 van de homepagina. De knoppen Bel/Mail staan ook onderaan elke dienstpagina.",
    spots: [
      text("Kleine regel", "contactSection.overline"),
      text("Titel", "contactSection.title"),
      text("Tekst", "contactSection.body"),
      text("Knop bellen", "contactSection.callBtn"),
      text("Knop mailen", "contactSection.mailBtn"),
      text("Labels", "contactSection.phoneLabel"),
      text("Telefoon", "business.phoneDisplay"),
      text("E-mail", "business.email"),
      text("Adres", "business.streetAddress"),
      text("Instagram", "business.instagramHandle"),
    ],
  },
  {
    title: "Homepagina: filosofie",
    icon: UserIcon,
    where: "Onder de tekst naast je portret.",
    spots: [text("Naam", "business.siteName"), text("Beroep", "business.jobTitle")],
  },
  {
    title: "Dienstpagina's: galerij, formules, andere diensten",
    icon: DocumentIcon,
    where: "Labels die op de drie dienstpagina's hetzelfde zijn.",
    spots: [
      text("Galerij: titel", "ui.spGalleryTitle"),
      text("Galerij: tekst", "ui.spGalleryNote"),
      text("Onderschrift A", "ui.navWhy"),
      text("Onderschrift C", "ui.navPiece"),
      text("Badge formule", "ui.spPopular"),
      text("Knop formule", "ui.spAsk"),
      text("Andere diensten", "ui.spCross"),
    ],
  },
  {
    title: "Footer",
    icon: ThListIcon,
    where: "Onderaan elke pagina.",
    spots: [
      text("Zin onder de naam", "footer.tagline"),
      text("Kolomtitel pagina's", "footer.navTitle"),
      text("Link Uitvaart", "nav.uitvaart"),
      text("Link Portret", "nav.portret"),
      text("Link Huwelijk", "nav.huwelijk"),
      text("Link homepagina", "nav.werk"),
      text("Kolomtitel contact", "footer.contactTitle"),
      text("Kolomtitel administratief", "footer.legalTitle"),
      text("BTW-nummer", "business.vatNumber"),
      text("IBAN", "business.iban"),
      text("Copyright", "footer.rights"),
      text("Slotregel", "footer.made"),
    ],
  },
  {
    title: "Google & delen (standaard)",
    icon: CaseIcon,
    optional: true,
    where: "Niet zichtbaar: standaard voor Google en delen, en lokale zoekresultaten (werkgebied, adres).",
    spots: [text("Titel", "seo.metaTitle"), text("Beschrijving", "seo.metaDescription"), photo("Foto bij delen", "seo.ogImage"), list("Werkgebied", "business.areaServed")],
  },
];

export const HomeOverviewInput = overviewInput({ label: "Homepagina", sections: HOME_SECTIONS, storageKey: "overview-home" });
export const ServiceOverviewInput = overviewInput({
  label: "Dienstpagina",
  sections: serviceSections,
  storageKey: "overview-service",
});
export const SettingsOverviewInput = overviewInput({ label: "Op elke pagina", sections: SETTINGS_SECTIONS, storageKey: "overview-settings" });

/* ---------- Keuzescherm (/nl) ---------- */

const ENTRY_SECTIONS: Section[] = [
  {
    title: "Linkerhelft · privé website",
    icon: HomeIcon,
    where: "De linkerhelft (op gsm bovenaan). Klik = naar de privé website (uitvaart, portret, huwelijk).",
    spots: [
      text("Kleine regel", "privateSide.overline"),
      text("Titel", "privateSide.title"),
      text("Zin", "privateSide.line"),
      text("Knop", "privateSide.cta"),
      photo("Foto", "privateSide.photo"),
    ],
  },
  {
    title: "Rechterhelft · corporate website",
    icon: CaseIcon,
    where: "De rechterhelft (op gsm onderaan). Klik = naar de corporate website (events, bedrijven).",
    spots: [
      text("Kleine regel", "corporateSide.overline"),
      text("Titel", "corporateSide.title"),
      text("Zin", "corporateSide.line"),
      text("Knop", "corporateSide.cta"),
      photo("Foto", "corporateSide.photo"),
    ],
  },
  {
    title: "Kleine teksten",
    icon: MenuIcon,
    optional: true,
    where: "Woordje op de schuine lijn, label ‘laatst bezocht’ en de onzichtbare paginatitel.",
    spots: [text("Op de lijn", "centerWord"), text("Laatst bezocht", "lastVisited"), text("Paginatitel", "heading")],
  },
  seo("de standaard uit Op elke pagina"),
];

export const EntryOverviewInput = overviewInput({ label: "Keuzescherm", sections: ENTRY_SECTIONS, storageKey: "overview-entry" });

/* ---------- Corporate homepagina (/en/corporate) ---------- */

const QUOTE: DocRef = { id: "corporateQuote", type: "corporateQuote", title: "Offerte-instellingen" };
const CORP: DocRef = { id: "corporatePage", type: "corporatePage", title: "Corporate homepagina" };
const small = (path: string) => text("Kleine teksten", path);

/* Same order as the page (components/corporate/CorporateSite.tsx) and as the tabs. */
const CORPORATE_SECTIONS: Section[] = [
  {
    title: "1. Bovenaan",
    icon: StarIcon,
    where: "Grote titel op drie regels, de foto ernaast met onderschrift, de tekst eronder, de vier feiten en de knoppen.",
    spots: [
      text("Titel regel 1", "hero.line1"),
      text("Titel regel 2", "hero.line2"),
      text("Titel regel 3", "hero.line3"),
      text("Tekst", "hero.lead"),
      text("Project van de foto", "hero.project"),
      photo("Foto", "hero.photo"),
      text("Onderschrift links", "hero.caption1"),
      text("Onderschrift rechts", "hero.caption2"),
      small("heroTexts"),
    ],
  },
  {
    title: "2. Diensten",
    icon: ImagesIcon,
    where: "De vier diensten met uitleg, trefwoorden en foto (verschijnt als je over een dienst gaat).",
    spots: [text("Titel", "servicesHeading"), list("Diensten", "services"), small("servicesTexts")],
  },
  {
    title: "3. Klanten",
    icon: UserIcon,
    where: "De band met klantenlogo's onder de diensten.",
    spots: [text("Titel", "clientsHeading"), list("Logo's", "clients")],
  },
  {
    title: "4. Projecten",
    icon: CaseIcon,
    where: "Selected work: de projectkaarten met filters, en de projectpagina die opent. Elk project (foto's, tekst, volgorde) is een eigen document onder Corporate website → Projecten.",
    spots: [
      text("Titel", "workHeading"),
      text("Label", "work.label"),
      text("Filters", "work.filters.all"),
      small("workTexts"),
      text("Projectpagina", "caseViewTexts"),
    ],
  },
  {
    title: "5. Werkwijze (Let’s talk)",
    icon: OlistIcon,
    where: "Het blok met de vijf stappen en de tekeningen.",
    spots: [text("Titel", "approach.heading"), text("Tekst", "approach.lead"), list("Stappen", "approach.steps"), small("approachTexts")],
  },
  {
    title: "6. Offerte",
    icon: BasketIcon,
    where: "Het blok “Build your quote” en de offertemaker die opent. Alleen de titel staat hier; kaartjes, stappen, teksten en prijzen staan in Offerte-instellingen.",
    spots: [text("Titel", "quoteHeading"), there("Kaartjes, stappen & prijzen", QUOTE)],
  },
  {
    title: "7. Reviews",
    icon: CommentIcon,
    where: "Wat klanten zeggen: één groot citaat, de andere in een lijst. Een review kan naar zijn project wijzen.",
    spots: [text("Titel", "voicesHeading"), list("Reviews", "reviews"), small("voicesTexts")],
  },
  {
    title: "8. Over mij",
    icon: UserIcon,
    where: "Je portret met twee alinea's en drie korte feiten (gevestigd in, werkgebied, talen).",
    spots: [
      text("Titel", "aboutHeading"),
      photo("Portret", "about.photo"),
      text("Alinea 1", "about.p1"),
      text("Alinea 2", "about.p2"),
      text("Gevestigd in", "about.based"),
      text("Werkgebied", "about.across"),
      text("Talen", "about.languages"),
      small("aboutTexts"),
    ],
  },
  {
    title: "9. FAQ",
    icon: HelpCircleIcon,
    where: "Veelgestelde vragen per onderwerp.",
    spots: [text("Titel", "faqHeading"), list("Groepen", "faq")],
  },
  {
    title: "10. Contact",
    icon: EnvelopeIcon,
    where: "Het contactblok onderaan, het contactvenster (knop Contact) en de balk op de gsm. Telefoon en e-mail komen uit Bedrijfsgegevens (gedeeld met de privé website).",
    spots: [
      text("Titel", "contactHeading"),
      text("Tekst", "contact.lead"),
      small("contactTexts"),
      text("Contactvenster", "sheetTexts"),
      text("Gsm-balk", "mobileTexts"),
      there("Telefoon & e-mail", SETTINGS, "business.phoneDisplay"),
    ],
  },
  {
    title: "Footer",
    icon: ThListIcon,
    where: "Helemaal onderaan: kolommen, de grote naam. Naam, BTW, adres en Instagram komen uit Bedrijfsgegevens.",
    spots: [small("footerTexts"), there("Naam, BTW & adres", SETTINGS, "business.vatNumber")],
  },
  {
    title: "Menu & overal",
    icon: MenuIcon,
    optional: true,
    where: "Het volledige-schermmenu (knop rechtsboven), de bovenbalk, het laadscherm en de knoppen die op meerdere plaatsen staan (“Build your quote”, “Call” …).",
    spots: [
      text("Menu: Diensten", "menu.services.label"),
      text("Menu: Work", "menu.work.label"),
      text("Menu: Contact", "menu.contact.label"),
      text("Knoppen (overal)", "commonTexts"),
      text("Bovenbalk", "headerTexts"),
      text("Laadscherm", "preloaderTexts"),
    ],
  },
  seo("de standaard uit Op elke pagina"),
];

export const CorporateOverviewInput = overviewInput({ label: "Corporate homepagina", sections: CORPORATE_SECTIONS, storageKey: "overview-corporate", baseLocale: "en" });

/* ---------- Offerte-instellingen ---------- */

const QUOTE_SECTIONS: Section[] = [
  {
    title: "1. Blok op de pagina",
    icon: BasketIcon,
    where: "Het blok “Build your quote” op de homepagina: de tekst, de drie tabbladen met kaartjes, “Always included” en het bonnetje “saved draft”.",
    spots: [there("Titel", CORP, "quoteHeading"), text("Tabbladen & kaartjes", "teaser"), list("Altijd inbegrepen", "alwaysIncluded"), small("teaserTexts")],
  },
  {
    title: "2. Stap 1 · jij & het event",
    icon: UserIcon,
    where: "De offertemaker (opent met “Build your quote”): naam, bedrijf, event, datum, budget, soort event. Hier ook de titels van alle stappen en de tekst na het versturen.",
    spots: [text("Soorten event", "events"), text("Teksten van de offertemaker", "builderTexts")],
  },
  {
    title: "3. Stap 2 · wat",
    icon: ImageIcon,
    where: "Foto en/of video, wat je zoekt, extra's, en het ⓘ-kaartje met een voorbeeld per keuze.",
    spots: [text("Medium", "medium"), text("Keuzes", "extras"), text("Voorbeeldkaartjes", "info"), photo("Foto's van de kaartjes", "infoPhotos.doc")],
  },
  {
    title: "4. Stap 3 · hoe snel",
    icon: StarIcon,
    where: "Hero rushes dezelfde avond, en wanneer de volledige galerij er is.",
    spots: [text("Hero rushes", "rush"), text("Levering", "speed")],
  },
  {
    title: "5. Stap 4 · gebruik",
    icon: LinkIcon,
    where: "De licentie (schuifregelaar), naamsvermelding en “Good to know”.",
    spots: [text("Licenties", "lic"), text("Uitlegkaartje", "licInfo"), text("Naamsvermelding", "credit"), list("Goed om te weten", "knowledge")],
  },
  {
    title: "6. Ticket & verzonden",
    icon: DocumentIcon,
    where: "Het ticket rechts dat meegroeit, en wat de klant ziet na het versturen.",
    spots: [small("ticketTexts"), text("De drie stappen", "doneSteps")],
  },
  {
    title: "Prijzen",
    icon: PackageIcon,
    optional: true,
    where: "Dagprijs, toeslagen, licentiepercentages en budgetschijven: de offerte rekent hiermee en de bedragen op de kaartjes passen zich aan. Leeg = de prijs uit het ontwerp.",
    spots: [text("Dagprijs", "prices.dayRate"), text("Licenties", "licences"), text("Budgetschijven", "budgets")],
  },
];

export const CorporateQuoteOverviewInput = overviewInput({ label: "Offerte-instellingen", sections: QUOTE_SECTIONS, storageKey: "overview-corporate-quote", baseLocale: "en" });
