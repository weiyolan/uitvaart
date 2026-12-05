import { describe, expect, it } from "vitest";
import { en } from "./en";
import { UI_STRINGS, uiStrings } from "./index";

/** Every leaf path of an object ("form.nextLabel", "corporate.ui.hero.tabs.0" …). */
function leaves(o: unknown, p = ""): [string, unknown][] {
  if (o && typeof o === "object") return Object.entries(o).flatMap(([k, v]) => leaves(v, p ? `${p}.${k}` : k));
  return [[p, o]];
}

describe("ui-strings", () => {
  const enKeys = leaves(en).map(([k]) => k).sort();

  for (const lang of ["nl", "en", "fr"] as const) {
    it(`${lang}: same keys as EN, every text non-empty`, () => {
      const all = leaves(uiStrings(lang));
      expect(all.map(([k]) => k).sort()).toEqual(enKeys);
      for (const [k, v] of all) {
        expect(typeof v, k).toBe("string");
        if (/\p{L}/u.test(en_at(k))) expect((v as string).trim(), k).not.toBe("");
      }
    });
  }

  it("nl/fr translate the private-site labels (not just copies of EN)", () => {
    expect(UI_STRINGS.nl.form.nextLabel).toBe("Volgende");
    expect(UI_STRINGS.fr.footer.legalTitle).toBe("Administratif");
  });

  it("unknown language → EN; corporate falls back to EN", () => {
    expect(uiStrings("de")).toBe(en);
    expect(uiStrings("nl").corporate.menu.about).toBe(en.corporate.menu.about);
  });
});

function en_at(path: string): string {
  return String(path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en) ?? "");
}

import { ARTIST_STRINGS } from "./artist";

describe("artist ui-strings", () => {
  const keys = (o: unknown) => leaves(o).map(([k]) => k).sort();
  for (const lang of ["nl", "fr"] as const) {
    it(`${lang}: same keys as EN, every text non-empty`, () => {
      expect(keys(ARTIST_STRINGS[lang])).toEqual(keys(ARTIST_STRINGS.en));
      for (const [k, v] of leaves(ARTIST_STRINGS[lang])) expect(typeof v === "function" || String(v).trim() !== "", k).toBe(true);
    });
  }
});
