import { describe, expect, it } from "vitest";
import { glyph } from "./font";
import { HeadlessHost } from "./headless";

const SUPPORTED = [
  ...Array.from({ length: 126 - 32 + 1 }, (_, i) => String.fromCharCode(32 + i)),
  ..."æøåÆØÅ",
];

describe("8x8 font", () => {
  it("has a glyph of 8 byte-sized rows for ASCII 32–126 and æøåÆØÅ", () => {
    for (const ch of SUPPORTED) {
      const g = glyph(ch);
      expect(g, `glyph for ${JSON.stringify(ch)}`).not.toBeNull();
      expect(g!).toHaveLength(8);
      for (const row of g!) expect(row >= 0 && row <= 255 && Number.isInteger(row)).toBe(true);
    }
  });

  it("draws every visible character with at least one pixel, and space with none", () => {
    for (const ch of SUPPORTED) {
      const pixels = glyph(ch)!.reduce((n, row) => n + row.toString(2).replace(/0/g, "").length, 0);
      if (ch === " ") expect(pixels).toBe(0);
      else expect(pixels, `pixels in ${JSON.stringify(ch)}`).toBeGreaterThan(0);
    }
  });

  it("gives every character its own shape", () => {
    const shapes = new Map<string, string>();
    for (const ch of SUPPORTED) {
      const key = glyph(ch)!.join(",");
      expect(shapes.get(key), `${JSON.stringify(ch)} looks like ${JSON.stringify(shapes.get(key))}`).toBeUndefined();
      shapes.set(key, ch);
    }
  });

  it("has no glyph for other characters, so text draws them as ?", () => {
    expect(glyph("€")).toBeNull();
    const a = new HeadlessHost(), b = new HeadlessHost();
    a.text(0, 0, "€", 15);
    b.text(0, 0, "?", 15);
    expect(a.snapshot(0, 0, 8, 8)).toBe(b.snapshot(0, 0, 8, 8));
  });

  it("draws text in 8-pixel steps at the given colour", () => {
    const h = new HeadlessHost();
    h.text(10, 10, "HI", 4);
    expect(h.snapshot(10, 10, 8, 8)).toBe(
      ["44004400", "44004400", "44004400", "44444400", "44004400", "44004400", "44004400", "00000000"].join("\n"),
    );
    expect(h.point(18, 10)).toBe(0); // I starts with a blank column
    expect(h.point(19, 10)).toBe(4);
  });
});
