// Owner: Person B. Drawing maths shared by HeadlessHost and the real screen.
// Pixels are palette indices (0–15), one byte each, row by row. Off-screen drawing is ignored.

import { glyph } from "./font";
import { SCREEN_HEIGHT as H, SCREEN_WIDTH as W } from "./types";

export const GLYPH_SIZE = 8;

export class Raster {
  readonly width = W;
  readonly height = H;
  readonly pixels = new Uint8Array(W * H);

  cls(): void {
    this.pixels.fill(0);
  }

  pset(x: number, y: number, c: number): void {
    if (x >= 0 && x < W && y >= 0 && y < H) this.pixels[y * W + x] = c;
  }

  point(x: number, y: number): number {
    return x >= 0 && x < W && y >= 0 && y < H ? this.pixels[y * W + x] : 0;
  }

  /** Bresenham, any direction, both end points included. */
  line(x1: number, y1: number, x2: number, y2: number, c: number): void {
    let x = Math.floor(x1), y = Math.floor(y1);
    const xe = Math.floor(x2), ye = Math.floor(y2);
    const dx = Math.abs(xe - x), dy = -Math.abs(ye - y);
    const sx = x < xe ? 1 : -1, sy = y < ye ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.pset(x, y, c);
      if (x === xe && y === ye) return;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  /** Midpoint circle outline. r = 0 draws one pixel, r < 0 draws nothing. */
  circle(cx: number, cy: number, r: number, c: number): void {
    cx = Math.floor(cx); cy = Math.floor(cy); r = Math.floor(r);
    if (r < 0) return;
    let x = r, y = 0, err = 1 - r;
    while (x >= y) {
      this.pset(cx + x, cy + y, c); this.pset(cx - x, cy + y, c);
      this.pset(cx + x, cy - y, c); this.pset(cx - x, cy - y, c);
      this.pset(cx + y, cy + x, c); this.pset(cx - y, cy + x, c);
      this.pset(cx + y, cy - x, c); this.pset(cx - y, cy - x, c);
      y++;
      if (err < 0) err += 2 * y + 1;
      else { x--; err += 2 * (y - x) + 1; }
    }
  }

  /** Filled rectangle, top-left (x, y), clipped to the screen. */
  rect(x: number, y: number, w: number, h: number, c: number): void {
    const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.floor(x + w)), y1 = Math.min(H, Math.floor(y + h));
    for (let row = y0; row < y1; row++) this.pixels.fill(c, row * W + x0, row * W + x1);
  }

  /** Rectangle outline, same box as rect(). */
  box(x: number, y: number, w: number, h: number, c: number): void {
    w = Math.floor(w); h = Math.floor(h);
    if (w <= 0 || h <= 0) return;
    const xr = x + w - 1, yb = y + h - 1;
    this.line(x, y, xr, y, c);
    this.line(x, yb, xr, yb, c);
    this.line(x, y, x, yb, c);
    this.line(xr, y, xr, yb, c);
  }

  /** 8×8 bitmap text, top-left at (x, y). Unknown characters draw as "?". */
  text(x: number, y: number, s: string, c: number): void {
    x = Math.floor(x); y = Math.floor(y);
    let i = 0;
    for (const ch of s) {
      const g = glyph(ch) ?? glyph("?");
      if (g) {
        const gx = x + i * GLYPH_SIZE;
        for (let row = 0; row < GLYPH_SIZE; row++) {
          const bits = g[row];
          for (let col = 0; col < GLYPH_SIZE; col++) {
            if (bits & (0x80 >> col)) this.pset(gx + col, y + row, c);
          }
        }
      }
      i++;
    }
  }
}
