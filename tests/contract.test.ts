import { describe, expect, it } from "vitest";
import { PALETTE, SCREEN_HEIGHT, SCREEN_WIDTH } from "../src/host/types";

describe("contract constants", () => {
  it("has a 320x200 screen", () => {
    expect([SCREEN_WIDTH, SCREEN_HEIGHT]).toEqual([320, 200]);
  });

  it("has 16 palette colours, black first and white last", () => {
    expect(PALETTE).toHaveLength(16);
    expect(PALETTE[0]).toBe("#000000");
    expect(PALETTE[15]).toBe("#FFFFFF");
  });
});
