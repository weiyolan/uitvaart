import { describe, expect, it } from "vitest";
import {
  categoryDoc,
  collectPhotos,
  corporateMatch,
  corporateSeoPatch,
  credits,
  i18n,
  photoId,
  projectDoc,
  type OldProject,
} from "./artist-transform";

const A1 = "image-aaa111-100x200-jpg";
const A2 = "image-bbb222-300x200-jpg";
const img = (id: string, extra = {}) => ({ asset: { _ref: id, originalFilename: `${id}.jpg` }, ...extra });

const base: OldProject = {
  _id: "x",
  title: " Come Back ",
  subTitle: "Feature film",
  slug: { current: "come-back" },
  cat: "bts",
  date: "2025-01-11",
  location: { _type: "localeStringOptional", en: "Brussels", fr: "Bruxelles", nl: "" },
  description: { en: "EN", nl: "NL" },
  mainImage: { alt: { en: "cover alt", nl: "cover nl" }, image: img(A1) },
  otherImages: [
    { _key: "k1", alt: { en: "gallery alt", nl: "galerij nl" }, border: true, position: { lg: { x: 1, y: 1, width: 12, height: 2, _type: "x" } }, image: img(A1) },
    { _key: "k2", alt: { nl: "tweede" }, image: img(A2, { hotspot: { _type: "sanity.imageHotspot", x: 0.5, y: 0.5, width: 1, height: 1 } }) },
  ],
  gridCols: { lg: 24, sm: 12 },
  by: ["Savage Film", "Eyeworks"],
  directed: ["Raf Roosens"],
  commissioned: [],
  partnerLink: "https://savagefilm.be",
  seoTitle: { en: "T" },
};

describe("i18n", () => {
  it("orders nl,en,fr and skips empties", () => {
    expect(i18n({ fr: "f", en: "e", nl: " " }, "String")).toEqual([
      { _key: "en", _type: "internationalizedArrayStringValue", language: "en", value: "e" },
      { _key: "fr", _type: "internationalizedArrayStringValue", language: "fr", value: "f" },
    ]);
  });
  it("returns undefined for empty input", () => {
    expect(i18n({ en: "" }, "Text")).toBeUndefined();
    expect(i18n(undefined, "Text")).toBeUndefined();
  });
});

describe("credits", () => {
  it("keeps fixed role order and drops empty roles", () => {
    expect(credits(base).map((c) => c.role)).toEqual(["by", "directed"]);
  });
});

describe("collectPhotos", () => {
  it("makes one photo per asset, gallery alt wins over cover alt", () => {
    const photos = collectPhotos([base]);
    expect(photos.size).toBe(2);
    const p1 = photos.get(A1)!;
    expect(p1._id).toBe("photo-artist-aaa111");
    expect((p1.alt as { value: string }[])[0].value).toBe("galerij nl");
    expect(p1.title).toBe(A1);
    expect((photos.get(A2)!.image as { hotspot: { x: number; _type: string } }).hotspot).toEqual({ _type: "sanity.imageHotspot", x: 0.5, y: 0.5, width: 1, height: 1 });
  });
});

describe("projectDoc", () => {
  const d = projectDoc(base);
  it("maps ids, fields and gallery keys", () => {
    expect(d._id).toBe("artist-come-back");
    expect(d.title).toBe("Come Back");
    expect(d.discipline).toBe("Feature film");
    expect(d.categories).toEqual(["bts"]);
    expect(d.cover).toEqual({ _type: "reference", _ref: photoId(A1) });
    expect(d.gallery).toEqual([
      { _key: "k1", _type: "artistShot", photo: { _type: "reference", _ref: "photo-artist-aaa111" }, border: true, position: { lg: { x: 1, y: 1, width: 12, height: 2 } } },
      { _key: "k2", _type: "artistShot", photo: { _type: "reference", _ref: "photo-artist-bbb222" } },
    ]);
    expect(d.gridCols).toEqual({ lg: 24, sm: 12 });
    expect(d.partnerLink).toBe("https://savagefilm.be");
    expect((d.location as unknown[]).length).toBe(2);
    expect(d.seo).toEqual({ _type: "seo", metaTitle: [{ _key: "en", _type: "internationalizedArrayStringValue", language: "en", value: "T" }] });
  });
  it("normalizes non-ASCII slugs", () => {
    const n = projectDoc({ ...base, slug: { current: "talvez-Ão" } });
    expect(n._id).toBe("artist-talvez-ao");
    expect(n.slug).toEqual({ _type: "slug", current: "talvez-ao" });
  });
  it("throws without a slug", () => {
    expect(() => projectDoc({ ...base, slug: undefined })).toThrow(/no slug/);
  });
});

describe("categoryDoc", () => {
  it("uses the homepageConfig colour, else the cover's darkMuted palette", () => {
    const pf = () => "photo-artist-x";
    expect(categoryDoc({ key: "bts", slug: "set-photography", order: 1, config: { bgColor: "#4B0E07", image: img(A1) } }, pf).bgColor).toBe("#4B0E07");
    const latest = { asset: { _ref: A2, metadata: { palette: { darkMuted: { background: "#123456" } } } } };
    const d = categoryDoc({ key: "art", slug: "personal-work", order: 2, latestCover: latest }, pf);
    expect(d.bgColor).toBe("#123456");
    expect(d._id).toBe("artistCategory-art");
    expect(d.cover).toEqual({ _type: "reference", _ref: "photo-artist-x" });
  });
});

describe("corporate", () => {
  const cases = [{ _id: "corporateCase-3", slug: "vrt-blendclub-xl" }];
  it("matches by old slug; the 2024 Blendclub is not matched", () => {
    expect(corporateMatch({ ...base, slug: { current: "blendclub-xl-2026" } }, cases)?._id).toBe("corporateCase-3");
    expect(corporateMatch({ ...base, slug: { current: "blendclub-xl-2024" } }, cases)).toBeUndefined();
    expect(corporateMatch({ ...base, slug: { current: "sporza-news-anchors" } }, [{ _id: "corporateCase-5", slug: "sporza-character-portraits" }])?._id).toBe("corporateCase-5");
  });
  it("patches with setIfMissing only", () => {
    expect(corporateSeoPatch({ ...base, seoDescription: { nl: "D" } }, "corporateCase-3")).toEqual({
      id: "corporateCase-3",
      setIfMissing: {
        seo: { _type: "seo" },
        "seo.metaTitle": [{ _key: "en", _type: "internationalizedArrayStringValue", language: "en", value: "T" }],
        "seo.metaDescription": [{ _key: "nl", _type: "internationalizedArrayTextValue", language: "nl", value: "D" }],
      },
    });
    expect(corporateSeoPatch({ ...base, seoTitle: undefined }, "c")).toBeUndefined();
  });
});
