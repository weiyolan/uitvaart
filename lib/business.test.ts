import { describe, expect, it } from "vitest";
import { callLabel, contactInfo, copyrightLine, vatLine } from "./business";

const B = {
  siteName: "Milo Weiler",
  phone: "+32 476 50 62 09",
  phoneDisplay: "+32 476 50 62 09",
  email: "m@example.com",
  instagramUrl: "https://instagram.com/miloweiler/",
  streetAddress: "Street 1",
  postalCode: "2640",
  city: "Mortsel",
  vatNumber: "BE 0791 549 197",
  bankName: "KBC",
  iban: "BE00 0000",
};

describe("contactInfo", () => {
  it("normalises the Bedrijfsgegevens", () => {
    const c = contactInfo(B);
    expect(c.tel).toBe("+32476506209");
    expect(c.wa).toBe("32476506209");
    expect(c.instagram).toEqual({ url: "https://instagram.com/miloweiler/", handle: "@miloweiler" });
    expect(c.address).toBe("Street 1, 2640 Mortsel");
    expect(c.bank).toBe("KBC BE00 0000");
  });
  it("empty fields stay empty (no hard-coded fallbacks)", () => {
    const c = contactInfo({});
    expect([c.tel, c.mail, c.address, c.vat, c.bank]).toEqual(["", "", "", "", ""]);
    expect(c.instagram).toBeNull();
    expect(vatLine(c, "nl")).toBe("");
  });
  it("labels VAT per language and builds the copyright line from the name", () => {
    const c = contactInfo(B);
    expect(vatLine(c, "fr")).toBe("TVA BE 0791 549 197");
    expect(copyrightLine(c, "en")).toBe(`© ${new Date().getFullYear()} Milo Weiler. All rights reserved.`);
  });
  it("call button: the number always comes from Bedrijfsgegevens", () => {
    const c = contactInfo({ ...B, phoneDisplay: "0476 11 22 33" });
    expect(callLabel("Bel +32 476 50 62 09", c)).toBe("Bel 0476 11 22 33");
    expect(callLabel("Appeler le", c)).toBe("Appeler le 0476 11 22 33");
  });
});
