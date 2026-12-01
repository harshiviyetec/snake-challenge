// Owner: Person B. Real 320×200 screen — CONTRACT.md §2 and §5.
// Drawing goes into the Raster (one byte per pixel, a plain array write). present() turns those
// palette numbers into colours and copies them to the canvas with a single putImageData.

import { Raster } from "./raster";
import { PALETTE, SCREEN_HEIGHT as H, SCREEN_WIDTH as W } from "./types";

/** The 16 palette colours as 32-bit RGBA words in this machine's byte order (for ImageData). */
export function paletteWords(): Uint32Array {
  const words = new Uint32Array(16);
  const bytes = new Uint8Array(words.buffer);
  PALETTE.forEach((hex, i) => {
    bytes[i * 4] = parseInt(hex.slice(1, 3), 16);
    bytes[i * 4 + 1] = parseInt(hex.slice(3, 5), 16);
    bytes[i * 4 + 2] = parseInt(hex.slice(5, 7), 16);
    bytes[i * 4 + 3] = 255;
  });
  return words;
}

const WORDS = paletteWords();

/** Palette numbers → RGBA words. Out-of-range numbers wrap (c AND 15) instead of breaking. */
export function toRGBA(pixels: Uint8Array, out: Uint32Array): void {
  for (let i = 0; i < pixels.length; i++) out[i] = WORDS[pixels[i] & 15];
}

export class Screen {
  readonly raster = new Raster();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly words: Uint32Array;

  constructor(canvas: HTMLCanvasElement) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Screen: canvas 2D is not available");
    this.ctx = ctx;
    this.image = ctx.createImageData(W, H);
    this.words = new Uint32Array(this.image.data.buffer);
    this.present();
  }

  /** Copy the hidden picture to the visible canvas. */
  present(): void {
    toRGBA(this.raster.pixels, this.words);
    this.ctx.putImageData(this.image, 0, 0);
  }
}
