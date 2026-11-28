// @ts-check
/* Sends a finished quote to /api/contact in the same shape as the private
   site's form (components/form/contact-schema.ts). The thank-you screen shows
   right away; only a failed send is reported, with a direct-contact fallback. */

/** @type {Record<string, [string, string]>} field name → [label, answer type] */
const FIELDS = {
  pname: ["Name", "short-text"],
  company: ["Company", "short-text"],
  role: ["Role", "short-text"],
  agency: ["Booking through an agency", "short-text"],
  email: ["E-mail", "email"],
  phone: ["Phone", "tel"],
  type: ["Type of event", "single-choice"],
  event: ["Event", "short-text"],
  date: ["Date", "date"],
  loc: ["Location", "short-text"],
  abroad: ["Abroad", "short-text"],
  guests: ["Guests", "short-text"],
  hours: ["Hours on site", "short-text"],
  chrs: ["Headshot hours", "short-text"],
  budget: ["Budget", "short-text"],
  medium: ["Photo / video", "single-choice"],
  speed: ["Delivery", "single-choice"],
  rush: ["Same-day selection", "single-choice"],
  lic: ["Licence", "single-choice"],
  credit: ["Photo credit", "single-choice"],
  extras: ["Extras", "multi-choice"],
  notes: ["Notes", "long-text"],
};

/**
 * @param {HTMLFormElement | HTMLElement} form
 * @param {(name: string) => string} val the engine's own value reader
 * @param {(msg: string) => void} toast
 */
export function submitQuote(form, val, toast) {
  const answers = Object.entries(FIELDS)
    .map(([name, [label, type]]) => {
      const value = val(name);
      return { key: name === "pname" ? "name" : name, label, type, value: type === "multi-choice" ? value.split(", ").filter(Boolean) : value };
    })
    .filter((a) => (Array.isArray(a.value) ? a.value.length : a.value));
  const estimate = document.getElementById("qdhv")?.textContent?.trim();
  if (estimate) answers.push({ key: "estimate", label: "Estimate shown", type: "short-text", value: estimate });
  const lang = location.pathname.split("/")[1] || "en";
  const hp = /** @type {HTMLInputElement | null} */ (form.querySelector('input[name="_hp"]'));
  fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service: "corporate", lang, consent: true, answers, _hp: hp?.value || "" }),
  })
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
    })
    .catch(() => toast("Sending failed. Please e-mail milo.weiler@gmail.com or call +32 476 50 62 09."));
}
