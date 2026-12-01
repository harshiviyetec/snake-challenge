// Owner: Person B. In-memory Host for tests in Node — CONTRACT.md §8.1.
// Behaves like the real screen, but pixels, printed text, keys and inputs all live in memory.

import { Raster } from "./raster";
import type { Host } from "./types";

export interface HeadlessOptions {
  /** Keys INKEY$ will return, in order, e.g. ["D", "D", "UP"]. Then "" forever. */
  keys?: string[];
  /** Answers INPUT will receive, in order. Running out throws an error. */
  inputs?: string[];
}

export class HeadlessHost implements Host {
  readonly raster = new Raster();
  /** Everything printed, including INPUT prompts and the echoed answers. */
  output = "";
  /** Every SOUND call, in order. */
  readonly sounds: { freq: number; ms: number }[] = [];
  /** Every TEXT call, in order (handy while the font is still empty). */
  readonly texts: { x: number; y: number; s: string; c: number }[] = [];
  /** How many times present() was called — one per frame shown. */
  frames = 0;

  private readonly keys: string[];
  private readonly inputs: string[];

  constructor(options: HeadlessOptions = {}) {
    this.keys = [...(options.keys ?? [])];
    this.inputs = [...(options.inputs ?? [])];
  }

  // ---- graphics -------------------------------------------------------------
  cls(): void { this.raster.cls(); }
  pset(x: number, y: number, c: number): void { this.raster.pset(x, y, c); }
  line(x1: number, y1: number, x2: number, y2: number, c: number): void { this.raster.line(x1, y1, x2, y2, c); }
  circle(x: number, y: number, r: number, c: number): void { this.raster.circle(x, y, r, c); }
  rect(x: number, y: number, w: number, h: number, c: number): void { this.raster.rect(x, y, w, h, c); }
  box(x: number, y: number, w: number, h: number, c: number): void { this.raster.box(x, y, w, h, c); }
  point(x: number, y: number): number { return this.raster.point(x, y); }

  text(x: number, y: number, s: string, c: number): void {
    this.texts.push({ x, y, s, c });
    this.raster.text(x, y, s, c);
  }

  present(): void { this.frames++; }

  // ---- input / output -------------------------------------------------------
  inkey(): string {
    return this.keys.shift() ?? "";
  }

  print(s: string): void {
    this.output += s;
  }

  async input(prompt: string): Promise<string> {
    const answer = this.inputs.shift();
    if (answer === undefined) throw new Error(`HeadlessHost: no test input left for prompt "${prompt}"`);
    this.output += prompt + answer + "\n";
    return answer;
  }

  sound(freq: number, ms: number): void {
    this.sounds.push({ freq, ms });
  }

  // ---- debugging helpers ----------------------------------------------------
  /** A small area of the screen as text, one hex digit per pixel. Useful in failing tests. */
  snapshot(x: number, y: number, w: number, h: number): string {
    const rows: string[] = [];
    for (let j = y; j < y + h; j++) {
      let row = "";
      for (let i = x; i < x + w; i++) row += this.point(i, j).toString(16).toUpperCase();
      rows.push(row);
    }
    return rows.join("\n");
  }
}
