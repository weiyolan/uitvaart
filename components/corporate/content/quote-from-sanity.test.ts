import { describe, expect, it } from "vitest";
import { quoteFromSanity } from "./quote-from-sanity";
import { QUOTE_DEFAULTS } from "./quote";

const en = (value: string) => [{ _key: "en", language: "en", value }];

describe("quoteFromSanity", () => {
  it("returns the design defaults without a document", () => {
    expect(quoteFromSanity(null, "en")).toBe(QUOTE_DEFAULTS);
  });

  it("applies prices and keeps the labels in step", () => {
    const q = quoteFromSanity({ prices: { dayRate: 900, speed_next: 350, rushPerDay: 120 }, licences: { extended_factor: 50, full_waiver: 70 } } as never, "en");
    expect(q.pricing.dayRate).toBe(900);
    expect(q.speed.find((s) => s.key === "next")).toMatchObject({ price: 350, tag: "+€350" });
    expect(q.presets.next.tag).toBe("+€350");
    expect(q.presets.rushA.tag).toBe("+€120/day");
    expect(q.lic.find((l) => l.key === "extended")).toMatchObject({ factor: 0.5, pt: "+50%", sliderNote: "Extended digital · +50%" });
    expect(q.presets.ext.tag).toBe("+50%");
    expect(q.presets.waiver.tag).toBe("+20–70%");
  });

  it("localizes with English fallback", () => {
    const q = quoteFromSanity({ events: { conference: [{ _key: "nl", language: "nl", value: "Congres" }], other: en("Something else") } } as never, "nl");
    expect(q.eventTypes.find((e) => e.key === "conference")?.value).toBe("Congres");
    expect(q.eventTypes.find((e) => e.key === "other")?.value).toBe("Something else");
    expect(q.eventTypes.find((e) => e.key === "brand")?.value).toBe("Brand activation or launch");
  });
});
