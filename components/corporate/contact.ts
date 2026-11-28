/* Contact details the engine writes into links and labels (data.CT).
   Filled from Studio → Op elke pagina → Bedrijfsgegevens; these are the fallback. */
export type ContactDetails = { tel: string; wa: string; disp: string; mail: string };
export const DEFAULT_CONTACT: ContactDetails = { tel: "+32476506209", wa: "32476506209", disp: "+32 476 50 62 09", mail: "milo.weiler@gmail.com" };
