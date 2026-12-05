import { describe, expect, it } from "vitest";
import { artistProjectPath, entryPath, homePath, languageAlternates, servicePath, switchLangPath } from "./routes";

describe("routes: Dutch without prefix", () => {
  it("builds nl paths without /nl, en/fr with their prefix", () => {
    expect(entryPath("nl")).toBe("/");
    expect(entryPath("en")).toBe("/en");
    expect(homePath("nl")).toBe("/prive");
    expect(homePath("fr")).toBe("/fr/prive");
    expect(artistProjectPath("nl", "alive")).toBe("/artist/alive");
    expect(servicePath("en", "uitvaart")).toBe("/en/diensten/uitvaart");
  });
  it("switches the language of a path", () => {
    expect(switchLangPath("/prive", "en")).toBe("/en/prive");
    expect(switchLangPath("/en/artist/alive", "nl")).toBe("/artist/alive");
    expect(switchLangPath("/fr", "nl")).toBe("/");
    expect(switchLangPath("/", "fr")).toBe("/fr");
    expect(switchLangPath("/en/corporate", "fr")).toBe("/fr/corporate");
  });
  it("hreflang x-default = the nl path", () => {
    expect(languageAlternates(homePath)).toEqual({ nl: "/prive", en: "/en/prive", fr: "/fr/prive", "x-default": "/prive" });
  });
});
