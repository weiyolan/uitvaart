/* Adds the fixed labels (lib/ui-strings) to the siteSettings query result, in
   the shape the private-site components already read: settings.nav,
   settings.ui.*, settings.foot.{navTitle,contactTitle,legalTitle,legal}. */
import { uiStrings, type UiStrings } from ".";
import { callLabel, contactInfo, copyrightLine, vatLine, type BusinessFields } from "../business";
import { isLocale } from "../i18n";

export type SiteUiLabels = ReturnType<typeof uiLabels>;
export type SiteFootLabels = Pick<UiStrings["footer"], "navTitle" | "contactTitle" | "legalTitle">;
type SiteSettingsIn = { ui: object; foot: object; business: BusinessFields; contact: { callBtn: string } };
export type WithSiteLabels<S extends SiteSettingsIn> = Omit<S, "ui" | "foot"> & {
  nav: UiStrings["nav"];
  ui: S["ui"] & SiteUiLabels;
  /* legal + rights are built from Bedrijfsgegevens (one source for every site). */
  foot: S["foot"] & SiteFootLabels & { legal: string[]; rights: string };
};

function uiLabels(L: UiStrings) {
  const s = L.service;
  return {
    railWork: L.rail.work,
    railServices: L.rail.services,
    railProcess: L.rail.process,
    serviceCta: L.home.serviceCta,
    themeLabel: L.themeLabel,
    spBack: s.back,
    navWhy: s.why,
    navHow: s.how,
    navPiece: s.piece,
    navPackages: s.packages,
    navFaq: s.faq,
    cross: s.cross,
    popular: s.popular,
    ask: s.ask,
  };
}

export function withSiteLabels<S extends SiteSettingsIn>(settings: S, lang: string): WithSiteLabels<S> {
  const L = uiStrings(lang);
  const f = L.footer;
  const loc = isLocale(lang) ? lang : "nl";
  const c = contactInfo(settings.business);
  return {
    ...settings,
    nav: L.nav,
    ui: { ...settings.ui, ...uiLabels(L) },
    /* The phone number in the call button always comes from Bedrijfsgegevens. */
    contact: { ...settings.contact, callBtn: callLabel(settings.contact.callBtn, c) },
    foot: {
      ...settings.foot,
      navTitle: f.navTitle,
      contactTitle: f.contactTitle,
      legalTitle: f.legalTitle,
      legal: [vatLine(c, loc), c.bank].filter(Boolean),
      rights: copyrightLine(c, loc),
    },
  };
}
