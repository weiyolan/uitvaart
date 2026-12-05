import { describe, expect, it } from "vitest";
import { plainExcerpt } from "./excerpt";

describe("plainExcerpt", () => {
  it("returns empty for nullish", () => {
    expect(plainExcerpt(null)).toBe("");
    expect(plainExcerpt(undefined)).toBe("");
    expect(plainExcerpt("")).toBe("");
  });
  it("keeps short text as is", () => expect(plainExcerpt("Setfotografie voor Alive.")).toBe("Setfotografie voor Alive."));
  it("strips markdown + collapses whitespace", () => expect(plainExcerpt("*\"Comeback\"* is **een** film\n\n> quote # x")).toBe('"Comeback" is een film quote x'));
  it("drops a leading bold-only language heading", () => expect(plainExcerpt("**Nederlands**\n*Comeback* is een film")).toBe("Comeback is een film"));
  it("keeps link text", () => expect(plainExcerpt("zie [Bluai](https://x.y) nu")).toBe("zie Bluai nu"));
  it("cuts at a word boundary with ellipsis", () => {
    const out = plainExcerpt("aaaa bbbb cccc dddd eeee", 12);
    expect(out).toBe("aaaa bbbb…");
    expect(out.length).toBeLessThanOrEqual(13);
  });
  it("hard-cuts a single long word", () => expect(plainExcerpt("a".repeat(30), 10)).toBe(`${"a".repeat(10)}…`));
  it("drops trailing punctuation before the ellipsis", () => expect(plainExcerpt("one two, three four five", 9)).toBe("one two…"));
});
