// Owner: Person B. Drawing maths shared by HeadlessHost and the real screen.
// Pixels are palette indices (0–15), one byte each, row by row. Off-screen drawing is ignored.

import { glyph } from "./font";
import { SCREEN_HEIGHT as H, SCREEN_WIDTH as W } from "./types";

export const GLYPH_SIZE = 8;

/** How far past the screen edge (in pixels) lines and circles are still drawn exactly. */
const GUARD = 4096;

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

  /**
   * Bresenham, any direction, both end points included.
   * Lines reaching further than GUARD pixels past the screen are clipped first, so huge
   * coordinates can't freeze the page. Lines with NaN or infinite ends draw nothing.
   */
  line(x1: number, y1: number, x2: number, y2: number, c: number): void {
    let x = Math.floor(x1), y = Math.floor(y1);
    let xe = Math.floor(x2), ye = Math.floor(y2);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(xe) || !Number.isFinite(ye)) return;
    // Both ends past the same screen edge: nothing to draw.
    if ((x < 0 && xe < 0) || (x >= W && xe >= W) || (y < 0 && ye < 0) || (y >= H && ye >= H)) return;

    if (x < -GUARD || x > W + GUARD || xe < -GUARD || xe > W + GUARD ||
        y < -GUARD || y > H + GUARD || ye < -GUARD || ye > H + GUARD) {
      // Liang–Barsky clip to the guard box around the screen.
      const ddx = xe - x, ddy = ye - y;
      if (!Number.isFinite(ddx) || !Number.isFinite(ddy)) return;
      let t0 = 0, t1 = 1;
      const ps = [-ddx, ddx, -ddy, ddy];
      const qs = [x + GUARD, W + GUARD - x, y + GUARD, H + GUARD - y];
      for (let k = 0; k < 4; k++) {
        const p = ps[k], q = qs[k];
        if (p === 0) { if (q < 0) return; continue; }
        const t = q / p;
        if (p < 0) { if (t > t1) return; if (t > t0) t0 = t; }
        else { if (t < t0) return; if (t < t1) t1 = t; }
      }
      const ox = x, oy = y;
      x = Math.round(ox + t0 * ddx); y = Math.round(oy + t0 * ddy);
      xe = Math.round(ox + t1 * ddx); ye = Math.round(oy + t1 * ddy);
    }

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

  /**
   * Midpoint circle outline. r = 0 draws one pixel, r < 0 draws nothing.
   * Circles that miss the screen are skipped, and circles bigger than GUARD are drawn by
   * scanning the screen's rows and columns, so huge radii can't freeze the page.
   */
  circle(cx: number, cy: number, r: number, c: number): void {
    cx = Math.floor(cx); cy = Math.floor(cy); r = Math.floor(r);
    if (!(r >= 0) || !Number.isFinite(r) || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
    // Entirely beside the screen.
    if (cx + r < 0 || cx - r >= W || cy + r < 0 || cy - r >= H) return;
    // The whole screen sits inside the ring.
    const fx = Math.max(Math.abs(cx), Math.abs(W - 1 - cx));
    const fy = Math.max(Math.abs(cy), Math.abs(H - 1 - cy));
    if (r > 1 && fx * fx + fy * fy < (r - 1) * (r - 1)) return;

    if (r > GUARD) {
      for (let j = 0; j < H; j++) {
        const d = j - cy;
        if (d < -r || d > r) continue;
        const h = Math.round(Math.sqrt((r - d) * (r + d)));
        this.pset(cx + h, j, c); this.pset(cx - h, j, c);
      }
      for (let i = 0; i < W; i++) {
        const d = i - cx;
        if (d < -r || d > r) continue;
        const h = Math.round(Math.sqrt((r - d) * (r + d)));
        this.pset(i, cy + h, c); this.pset(i, cy - h, c);
      }
      return;
    }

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
