import { describe, expect, it } from "vitest";
import { HeadlessHost } from "./headless";
import type { Host } from "./types";

const count = (h: HeadlessHost, c: number) => h.raster.pixels.filter((p) => p === c).length;

describe("HeadlessHost graphics", () => {
  it("starts black, and pset/point round-trip", () => {
    const h = new HeadlessHost();
    expect(h.point(10, 20)).toBe(0);
    h.pset(10, 20, 4);
    expect(h.point(10, 20)).toBe(4);
    expect(h.point(0, 0)).toBe(0); // the rest is still black
  });

  it("silently ignores off-screen pixels and reads them as 0", () => {
    const h = new HeadlessHost();
    for (const [x, y] of [[-1, 0], [0, -1], [320, 0], [0, 200], [9999, 9999]]) h.pset(x, y, 5);
    expect(count(h, 5)).toBe(0);
    expect(h.point(-1, -1)).toBe(0);
    expect(h.point(320, 200)).toBe(0);
  });

  it("cls clears to colour 0", () => {
    const h = new HeadlessHost();
    h.rect(0, 0, 320, 200, 7);
    h.cls();
    expect(count(h, 0)).toBe(320 * 200);
  });

  it("draws horizontal, vertical and reversed lines including both ends", () => {
    const h = new HeadlessHost();
    h.line(10, 5, 20, 5, 1);
    expect(h.snapshot(9, 5, 13, 1)).toBe("0111111111110");
    h.line(3, 30, 3, 25, 2);
    for (let y = 25; y <= 30; y++) expect(h.point(3, y)).toBe(2);
    expect(count(h, 2)).toBe(6);
  });

  it("draws a diagonal line", () => {
    const h = new HeadlessHost();
    h.line(0, 0, 4, 4, 3);
    expect(h.snapshot(0, 0, 5, 5)).toBe(["30000", "03000", "00300", "00030", "00003"].join("\n"));
  });

  it("clips a line that runs off the screen (the rings test line)", () => {
    const h = new HeadlessHost();
    h.line(0, 100, 320, 100, 4);
    expect(count(h, 4)).toBe(320);
  });

  it("draws huge lines quickly and still crosses the screen", () => {
    const h = new HeadlessHost();
    const t = performance.now();
    h.line(-2e9, 100, 2e9, 100, 4);
    expect(count(h, 4)).toBe(320); // the whole row
    h.line(160, -1e12, 160, 1e12, 5);
    h.line(-1e9, -1e9, 1e9, 1e9, 6); // the y = x diagonal
    expect(performance.now() - t).toBeLessThan(200);
    expect(h.point(160, 0)).toBe(5);
    expect(h.point(160, 199)).toBe(5);
    expect(h.point(50, 50)).toBe(6);
    expect(h.point(199, 199)).toBe(6);
  });

  it("ignores lines with infinite or NaN ends, and lines fully off one side", () => {
    const h = new HeadlessHost();
    h.line(0, 0, Infinity, 0, 7);
    h.line(-Infinity, 5, 10, 5, 7);
    h.line(NaN, 0, 10, 10, 7);
    h.line(-50, -5, 400, -1, 7);
    expect(count(h, 7)).toBe(0);
  });

  it("draws or skips huge circles quickly", () => {
    const h = new HeadlessHost();
    const t = performance.now();
    h.circle(160, 100, 1e9, 8); // screen is inside the ring
    h.circle(5e9, 5e9, 10, 8); // far away
    h.circle(160, 100, Infinity, 8);
    expect(count(h, 8)).toBe(0);
    h.circle(160 - 1e8, 100, 1e8, 9); // right edge of the circle is x = 160
    expect(performance.now() - t).toBeLessThan(200);
    expect(h.point(160, 100)).toBe(9);
    expect(h.point(160, 0)).toBe(9);
    expect(h.point(161, 100)).toBe(0);
  });

  it("draws a circle through its four extreme points, hollow inside", () => {
    const h = new HeadlessHost();
    h.circle(160, 100, 10, 2);
    expect(h.point(170, 100)).toBe(2);
    expect(h.point(150, 100)).toBe(2);
    expect(h.point(160, 90)).toBe(2);
    expect(h.point(160, 110)).toBe(2);
    expect(h.point(160, 100)).toBe(0);
  });

  it("circle radius 0 is one pixel, negative radius is nothing", () => {
    const h = new HeadlessHost();
    h.circle(50, 50, 0, 6);
    expect(count(h, 6)).toBe(1);
    h.circle(80, 80, -3, 9);
    expect(count(h, 9)).toBe(0);
  });

  it("rect is filled and exactly w by h (a snake cell)", () => {
    const h = new HeadlessHost();
    h.rect(8, 16, 8, 8, 10);
    expect(count(h, 10)).toBe(64);
    expect(h.point(8, 16)).toBe(10);
    expect(h.point(15, 23)).toBe(10);
    expect(h.point(16, 23)).toBe(0);
    expect(h.point(15, 24)).toBe(0);
  });

  it("rect is clipped at the screen edges and ignores empty sizes", () => {
    const h = new HeadlessHost();
    h.rect(316, 196, 8, 8, 12);
    expect(count(h, 12)).toBe(16);
    h.rect(-4, -4, 8, 8, 13);
    expect(count(h, 13)).toBe(16);
    h.rect(10, 10, 0, 5, 14);
    h.rect(10, 10, 5, -5, 14);
    expect(count(h, 14)).toBe(0);
  });

  it("box is an outline of the same area as rect", () => {
    const h = new HeadlessHost();
    h.box(0, 0, 4, 3, 15);
    expect(h.snapshot(0, 0, 5, 4)).toBe(["FFFF0", "F00F0", "FFFF0", "00000"].join("\n"));
  });

  it("records text calls", () => {
    const h = new HeadlessHost();
    h.text(10, 10, "RINGS", 4);
    expect(h.texts).toEqual([{ x: 10, y: 10, s: "RINGS", c: 4 }]);
  });

  it("counts frames on present()", () => {
    const h = new HeadlessHost();
    h.present();
    h.present();
    expect(h.frames).toBe(2);
  });
});

describe("HeadlessHost input and output", () => {
  it("collects printed text", () => {
    const h = new HeadlessHost();
    h.print("SUM=");
    h.print("385\n");
    expect(h.output).toBe("SUM=385\n");
  });

  it("hands out keys in order, then empty strings", () => {
    const h = new HeadlessHost({ keys: ["D", "UP"] });
    expect([h.inkey(), h.inkey(), h.inkey()]).toEqual(["D", "UP", ""]);
  });

  it("answers INPUT from the list and echoes it to the output", async () => {
    const h = new HeadlessHost({ inputs: ["42"] });
    await expect(h.input("AGE? ")).resolves.toBe("42");
    expect(h.output).toBe("AGE? 42\n");
    await expect(h.input("AGAIN? ")).rejects.toThrow(/no test input left/);
  });

  it("records sounds", () => {
    const h = new HeadlessHost();
    h.sound(440, 100);
    expect(h.sounds).toEqual([{ freq: 440, ms: 100 }]);
  });

  it("satisfies the Host interface", () => {
    const host: Host = new HeadlessHost();
    expect(typeof host.present).toBe("function");
  });
});
