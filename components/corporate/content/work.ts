/* Work section + case overlay content that is not per case (filters, labels).
   Owned by sections/Work and overlays/CaseOverlay. Defaults = the design's copy (EN).
   Not yet part of CorporateContent: read it with workContent(content). */
import type { CorporateContent } from "./types";

export type WorkFilter = {
  /** Case category key ("all" shows every case). */
  key: string;
  label: string;
};

export type WorkContent = {
  /** Section label number, "(03)". */
  num: string;
  /** Section label, "Selected work". */
  label: string;
  filters: WorkFilter[];
  /** Third HUD field ("BXL ⟶ EU"). */
  hudRoute: string;
};

export const WORK_DEFAULTS: WorkContent = {
  num: "(03)",
  label: "Selected work",
  filters: [
    { key: "all", label: "All" },
    { key: "ev", label: "Events" },
    { key: "br", label: "Brand" },
    { key: "po", label: "Portraits" },
  ],
  hudRoute: "BXL ⟶ EU",
};

/** The work content of the page (defaults until it is wired to Sanity). */
export function workContent(content: CorporateContent): WorkContent {
  const w = (content as CorporateContent & { work?: Partial<WorkContent> }).work;
  return w ? { ...WORK_DEFAULTS, ...w } : WORK_DEFAULTS;
}
