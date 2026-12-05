/* Sends a finished quote to /api/contact in the same shape as the private
   site's form (components/form/contact-schema.ts). The thank-you screen shows
   right away; only a failed send is reported, with a direct-contact fallback.
   (Port of the design's submit.js — payload shape and labels unchanged.) */
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n";

type FieldType = "short-text" | "email" | "tel" | "single-choice" | "date" | "multi-choice" | "long-text";

/** field → [type, EN, NL, FR] label */
const FIELDS: Record<string, [FieldType, string, string, string]> = {
  pname: ["short-text", "Name", "Naam", "Nom"],
  company: ["short-text", "Company", "Bedrijf", "Entreprise"],
  role: ["short-text", "Role", "Functie", "Fonction"],
  agency: ["short-text", "Booking through an agency", "Via een bureau", "Via une agence"],
  email: ["email", "E-mail", "E-mail", "E-mail"],
  phone: ["tel", "Phone", "Telefoon", "Téléphone"],
  type: ["single-choice", "Type of event", "Soort event", "Type d’événement"],
  event: ["short-text", "Event", "Event", "Événement"],
  date: ["date", "Date", "Datum", "Date"],
  loc: ["short-text", "Location", "Locatie", "Lieu"],
  abroad: ["short-text", "Abroad", "Buitenland", "À l’étranger"],
  guests: ["short-text", "Guests", "Gasten", "Invités"],
  hours: ["short-text", "Hours on site", "Uren ter plaatse", "Heures sur place"],
  chrs: ["short-text", "Headshot hours", "Uren headshots", "Heures de portraits"],
  budget: ["short-text", "Budget", "Budget", "Budget"],
  medium: ["single-choice", "Photo / video", "Foto / video", "Photo / vidéo"],
  speed: ["single-choice", "Delivery", "Levering", "Livraison"],
  rush: ["single-choice", "Same-day selection", "Selectie dezelfde dag", "Sélection le jour même"],
  lic: ["single-choice", "Licence", "Licentie", "Licence"],
  credit: ["single-choice", "Photo credit", "Naamsvermelding", "Crédit photo"],
  extras: ["multi-choice", "Extras", "Extra’s", "Extras"],
  notes: ["long-text", "Notes", "Opmerkingen", "Remarques"],
  estimate: ["short-text", "Estimate shown", "Getoonde schatting", "Estimation affichée"],
};
const LANG_COL: Record<string, 1 | 2 | 3> = { en: 1, nl: 2, fr: 3 };

export type QuoteAnswer = { key: string; label: string; type: FieldType; value: string | string[] };
export type QuotePayload = { service: "corporate"; lang: string; consent: true; answers: QuoteAnswer[]; _hp: string };

/** Builds the request body. `values`: form value per field name (see store.fieldValues). */
export function quotePayload(values: Record<string, string>, opts: { lang: string; estimate?: string; hp?: string }): QuotePayload {
  const { lang } = opts;
  const col = LANG_COL[lang] ?? 1;
  const label = (name: string) => FIELDS[name][col];
  const answers: QuoteAnswer[] = Object.entries(FIELDS)
    .filter(([name]) => name !== "estimate")
    .map(([name, [type]]): QuoteAnswer => {
      const value = values[name] ?? "";
      return { key: name === "pname" ? "name" : name, label: label(name), type, value: type === "multi-choice" ? value.split(", ").filter(Boolean) : value };
    })
    .filter((a) => (Array.isArray(a.value) ? a.value.length : a.value));
  const estimate = opts.estimate?.trim();
  if (estimate) answers.push({ key: "estimate", label: label("estimate"), type: "short-text", value: estimate });
  return { service: "corporate", lang, consent: true, answers, _hp: opts.hp || "" };
}

/** POSTs the quote; `onFail` gets the fallback message when sending fails. */
export function submitQuote(
  values: Record<string, string>,
  opts: { lang?: string; estimate?: string; hp?: string; contact: { disp: string; mail: string }; onFail: (msg: string) => void },
) {
  const first = location.pathname.split("/")[1];
  const lang = opts.lang || (isLocale(first) ? first : DEFAULT_LOCALE);
  const body = quotePayload(values, { lang, estimate: opts.estimate, hp: opts.hp });
  return fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
    })
    .catch(() => opts.onFail(`Sending failed. Please e-mail ${opts.contact.mail} or call ${opts.contact.disp}.`));
}
