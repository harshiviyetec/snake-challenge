// Owner: Person B. The real Host for the page — CONTRACT.md §8.1.
// Puts the screen, keyboard, sound and the console panel behind the one interface the engine uses.

import type { Keyboard } from "./keyboard";
import type { Screen } from "./screen";
import type { Sound } from "./sound";
import { SCREEN_HEIGHT as H, SCREEN_WIDTH as W, type Host } from "./types";

/** Where PRINT and INPUT go: the console panel under the screen (CONTRACT §6). */
export interface ConsoleSink {
  print(s: string): void;
  input(prompt: string): Promise<string>;
}

export class BrowserHost implements Host {
  private readonly px: Uint8Array;

  constructor(
    readonly screen: Screen,
    readonly keyboard: Keyboard,
    readonly audio: Sound,
    private readonly out: ConsoleSink,
  ) {
    this.px = screen.raster.pixels;
  }

  /** Fresh start for RUN: black screen, empty key queue. */
  reset(): void {
    this.screen.raster.cls();
    this.screen.present();
    this.keyboard.clear();
  }

  // ---- graphics -------------------------------------------------------------
  cls(): void { this.screen.raster.cls(); }

  /** The hot path (CONTRACT §8.2 fast path): a bounds check and one array write. */
  pset(x: number, y: number, c: number): void {
    if (x >= 0 && x < W && y >= 0 && y < H) this.px[y * W + x] = c;
  }

  point(x: number, y: number): number {
    return x >= 0 && x < W && y >= 0 && y < H ? this.px[y * W + x] : 0;
  }

  line(x1: number, y1: number, x2: number, y2: number, c: number): void { this.screen.raster.line(x1, y1, x2, y2, c); }
  circle(x: number, y: number, r: number, c: number): void { this.screen.raster.circle(x, y, r, c); }
  rect(x: number, y: number, w: number, h: number, c: number): void { this.screen.raster.rect(x, y, w, h, c); }
  box(x: number, y: number, w: number, h: number, c: number): void { this.screen.raster.box(x, y, w, h, c); }
  text(x: number, y: number, s: string, c: number): void { this.screen.raster.text(x, y, s, c); }

  /** Pictures shown so far (one per present()), for the page's frames-per-second display. */
  frames = 0;

  present(): void {
    this.screen.present();
    this.frames++;
  }

  // ---- input / output -------------------------------------------------------
  inkey(): string { return this.keyboard.inkey(); }
  print(s: string): void { this.out.print(s); }

  input(prompt: string): Promise<string> {
    this.screen.present(); // show what was drawn before the program waits
    return this.out.input(prompt);
  }

  sound(freq: number, ms: number): void { this.audio.play(freq, ms); }
}
