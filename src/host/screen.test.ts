import { describe, expect, it } from "vitest";
import { paletteWords, toRGBA } from "./screen";
import { PALETTE } from "./types";

const rgba = (word: number) => Array.from(new Uint8Array(new Uint32Array([word]).buffer));
const hexBytes = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

describe("screen colours", () => {
  it("turns every palette entry into opaque RGBA bytes", () => {
    const words = paletteWords();
    PALETTE.forEach((hex, i) => expect(rgba(words[i])).toEqual(hexBytes(hex)));
  });

  it("maps palette numbers to pixels, wrapping numbers above 15", () => {
    const out = new Uint32Array(3);
    toRGBA(new Uint8Array([0, 15, 17]), out);
    expect(rgba(out[0])).toEqual(hexBytes(PALETTE[0]));
    expect(rgba(out[1])).toEqual(hexBytes(PALETTE[15]));
    expect(rgba(out[2])).toEqual(hexBytes(PALETTE[1]));
  });
});
