/* Adds the fixed labels (lib/ui-strings) to the siteSettings query result, in
   the shape the private-site components already read: settings.nav,
   settings.ui.*, settings.foot.{navTitle,contactTitle,legalTitle,legal}. */
import { uiStrings, type UiStrings } from ".";

export type SiteUiLabels = ReturnType<typeof uiLabels>;
export type SiteFootLabels = Pick<UiStrings["footer"], "navTitle" | "contactTitle" | "legalTitle">;
export type WithSiteLabels<S extends { ui: object; foot: { legal: string[] } }> = Omit<S, "ui" | "foot"> & {
  nav: UiStrings["nav"];
  ui: S["ui"] & SiteUiLabels;
  foot: S["foot"] & SiteFootLabels;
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

export function withSiteLabels<S extends { ui: object; foot: { legal: string[] } }>(settings: S, lang: string): WithSiteLabels<S> {
  const L = uiStrings(lang);
  const f = L.footer;
  return {
    ...settings,
    nav: L.nav,
    ui: { ...settings.ui, ...uiLabels(L) },
    foot: {
      ...settings.foot,
      navTitle: f.navTitle,
      contactTitle: f.contactTitle,
      legalTitle: f.legalTitle,
      // legal[0] is the VAT number: "BTW BE0…" (empty stays empty).
      legal: settings.foot.legal.map((v, i) => (i === 0 && v ? `${f.vat} ${v}` : v)),
    },
  };
}
