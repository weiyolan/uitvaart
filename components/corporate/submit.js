// @ts-check
/* Sends a finished quote to /api/contact in the same shape as the private
   site's form (components/form/contact-schema.ts). The thank-you screen shows
   right away; only a failed send is reported, with a direct-contact fallback. */

/** @type {Record<string, [string, string, string, string]>} field → [type, EN, NL, FR] label */
const FIELDS = {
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
const LANG_COL = { en: 1, nl: 2, fr: 3 };

/**
 * @param {HTMLFormElement | HTMLElement} form
 * @param {(name: string) => string} val the engine's own value reader
 * @param {(msg: string) => void} toast
 * @param {{ disp: string, mail: string }} ct contact details for the fallback message
 */
export function submitQuote(form, val, toast, ct) {
  const lang = location.pathname.split("/")[1] || "en";
  const col = LANG_COL[/** @type {"en"|"nl"|"fr"} */ (lang)] ?? 1;
  const label = (/** @type {string} */ name) => FIELDS[name][col];
  const answers = Object.entries(FIELDS)
    .filter(([name]) => name !== "estimate")
    .map(([name, [type]]) => {
      const value = val(name);
      return { key: name === "pname" ? "name" : name, label: label(name), type, value: type === "multi-choice" ? value.split(", ").filter(Boolean) : value };
    })
    .filter((a) => (Array.isArray(a.value) ? a.value.length : a.value));
  const estimate = document.getElementById("qdhv")?.textContent?.trim();
  if (estimate) answers.push({ key: "estimate", label: label("estimate"), type: "short-text", value: estimate });
  const hp = /** @type {HTMLInputElement | null} */ (form.querySelector('input[name="_hp"]'));
  fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service: "corporate", lang, consent: true, answers, _hp: hp?.value || "" }),
  })
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
    })
    .catch(() => toast(`Sending failed. Please e-mail ${ct.mail} or call ${ct.disp}.`));
}
