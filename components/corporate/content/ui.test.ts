import { describe, expect, it } from "vitest";
import { UI_DEFAULTS, fill, textsFrom } from "./ui";
import { quoteFromSanity } from "./quote-from-sanity";

const en = (value: string) => [{ _key: "en", language: "en", value }];

describe("textsFrom", () => {
  it("returns the defaults when nothing is filled in", () => {
    expect(textsFrom(UI_DEFAULTS, undefined, "nl")).toEqual(UI_DEFAULTS);
  });
  it("overlays strings, array elements (p1, p2 …) and keeps the default's outer spaces", () => {
    const t = textsFrom(UI_DEFAULTS, { hero: { call: en("Bel me"), tabs: { p2: { p2: en("Gent") } } } }, "nl");
    expect(t.hero.call).toBe("Bel me ");
    expect(t.hero.tabs[1]).toEqual(["Based in", "Gent"]);
    expect(t.hero.tabs[0]).toEqual(UI_DEFAULTS.hero.tabs[0]);
  });
  it("prefers the language, then EN; fixed strings stay fixed", () => {
    const raw = { voices: { stars: en("x"), label: [...en("Reviews EN"), { _key: "nl", language: "nl", value: "Reviews NL" }] } };
    expect(textsFrom(UI_DEFAULTS, raw, "nl").voices.label).toBe(" Reviews NL");
    expect(textsFrom(UI_DEFAULTS, raw, "fr").voices.label).toBe(" Reviews EN");
    expect(textsFrom(UI_DEFAULTS, raw, "nl").voices.stars).toBe("★★★★★");
  });
  it("fills placeholders", () => expect(fill("{n} frames", { n: 3 })).toBe("3 frames"));
});

describe("quote option texts", () => {
  it("overlays option labels and info-card photos by key", () => {
    const q = quoteFromSanity(
      { options: { extras: { doc: { label: en("Volledige reportage") } } }, infoPhotos: { doc: { _ref: "corp-g-x" } } } as never,
      "nl",
    );
    expect(q.extras.find((e) => e.key === "doc")?.label).toBe("Volledige reportage");
    expect(q.extras.find((e) => e.key === "doc")?.receipt).toBe("FULL PHOTO DOCUMENTARY");
    expect(q.info.doc.img).toBe("corp-g-x");
  });
});
