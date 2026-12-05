/* Studio → Op elke pagina → Bedrijfsgegevens is the ONE source of Milo's
   contact and company facts. Every site (private footer, service footer,
   corporate header/sheet/footer/receipt, artist contact window, JSON-LD,
   contact emails) reads them through contactInfo(): no copies in code, no
   hard-coded fallbacks. An empty Studio field = that line is not shown. */
import { stegaClean } from "@sanity/client/stega";
import type { Locale } from "./i18n";

/** The raw business fields as the queries project them (any subset). */
export type BusinessFields = Partial<
  Record<
    | "siteName"
    | "phone"
    | "phoneDisplay"
    | "email"
    | "instagramUrl"
    | "instagramHandle"
    | "streetAddress"
    | "postalCode"
    | "city"
    | "vatNumber"
    | "bankName"
    | "iban",
    string | null
  >
>;

export type ContactInfo = {
  name: string;
  /** tel: value, digits and a leading + only ("" when no phone). */
  tel: string;
  /** The phone as shown ("+32 476 50 62 09"). */
  telDisplay: string;
  /** wa.me number (digits only). */
  wa: string;
  mail: string;
  instagram: { url: string; handle: string } | null;
  /** "Street 1, 2640 City" */
  address: string;
  /** "BE 0791 549 197" (without the BTW/VAT/TVA label: see vatLabel). */
  vat: string;
  /** "KBC BE07 …" */
  bank: string;
};

const s = (v: string | null | undefined) => (v ? stegaClean(v).trim() : "");

export function contactInfo(b: BusinessFields | null | undefined): ContactInfo {
  const phone = s(b?.phone);
  const tel = phone.replace(/[^\d+]/g, "");
  const insta = s(b?.instagramUrl);
  const handle = s(b?.instagramHandle) || (insta ? "@" + (insta.replace(/\/+$/, "").split("/").pop() ?? "") : "");
  return {
    name: s(b?.siteName) || "Milo Weiler",
    tel,
    telDisplay: s(b?.phoneDisplay) || phone,
    wa: tel.replace(/^\+/, ""),
    mail: s(b?.email),
    instagram: insta ? { url: insta, handle } : null,
    address: [s(b?.streetAddress), [s(b?.postalCode), s(b?.city)].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    vat: s(b?.vatNumber),
    bank: [s(b?.bankName), s(b?.iban)].filter(Boolean).join(" "),
  };
}

/** The VAT label in the site language. */
export const VAT_LABEL: Record<Locale, string> = { nl: "BTW", en: "VAT", fr: "TVA" };

/** "BTW BE 0791 549 197" ("" without a VAT number). */
export function vatLine(c: ContactInfo, lang: Locale): string {
  return c.vat ? `${VAT_LABEL[lang]} ${c.vat}` : "";
}

const RIGHTS: Record<Locale, string> = { nl: "Alle rechten voorbehouden.", en: "All rights reserved.", fr: "Tous droits réservés." };

/** "© 2026 Milo Weiler. All rights reserved." — year of the build, name from the Studio. */
export function copyrightLine(c: ContactInfo, lang: Locale): string {
  return `© ${new Date().getFullYear()} ${c.name}. ${RIGHTS[lang]}`;
}

/** A Studio call-button text with the number built in ("Bel +32 476 …") →
    the text without it, so the number always comes from Bedrijfsgegevens. */
export function callLabel(text: string | null | undefined, c: ContactInfo): string {
  const label = s(text).replace(/[+\d][\d\s()./-]{6,}$/, "").trim();
  return [label, c.telDisplay].filter(Boolean).join(" ");
}
