import { describe, expect, it } from "vitest";
import { MAX_SCALE, MIN_SCALE, anchoredZoom, clampTranslate, containedRect } from "./zoomMath";

describe("containedRect", () => {
  it("fills the box without an aspect ratio", () => {
    expect(containedRect(800, 600, undefined)).toEqual({ iw: 800, ih: 600, ox: 0, oy: 0 });
  });
  it("letterboxes a wide box around a portrait image", () => {
    expect(containedRect(800, 400, 0.5)).toEqual({ iw: 200, ih: 400, ox: 300, oy: 0 });
  });
  it("pillarboxes a tall box around a landscape image", () => {
    expect(containedRect(400, 800, 2)).toEqual({ iw: 400, ih: 200, ox: 0, oy: 300 });
  });
});

describe("clampTranslate", () => {
  it("centres the image when it is smaller than the box", () => {
    const r = clampTranslate(400, 400, 1, 1, 123, -50);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(0);
  });
  it("keeps the scaled image covering the box when zoomed", () => {
    const at = (x: number, y: number) => clampTranslate(400, 400, 1, 2, x, y);
    expect(at(500, 500).x).toBeCloseTo(0);
    expect(at(500, 500).y).toBeCloseTo(0);
    expect(at(-900, -900)).toEqual({ x: -400, y: -400 });
    expect(at(-100, -250)).toEqual({ x: -100, y: -250 });
  });
});

describe("anchoredZoom", () => {
  it("keeps the anchor point fixed", () => {
    const r = anchoredZoom(1, 0, 0, 100, 50, 2);
    expect(r).toEqual({ s: 2, x: -100, y: -50 });
    // image point under (100,50) before: (100,50); after: (100 - x)/s
    expect((100 - r.x) / r.s).toBe(100);
    expect((50 - r.y) / r.s).toBe(50);
  });
  it("clamps the scale to [MIN_SCALE, MAX_SCALE]", () => {
    expect(anchoredZoom(1, 0, 0, 0, 0, 100).s).toBe(MAX_SCALE);
    expect(anchoredZoom(2, 0, 0, 0, 0, 0.1).s).toBe(MIN_SCALE);
  });
});
