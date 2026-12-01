// Owner: Person B. The plug between Brain (engine) and Body (host) — CONTRACT.md §8.1.
// Do not change without agreement from the whole team.

export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 200;

/** CONTRACT.md §2 palette, index 0–15, as #RRGGBB. */
export const PALETTE: readonly string[] = [
  "#000000", "#0000AA", "#00AA00", "#00AAAA",
  "#AA0000", "#AA00AA", "#AA5500", "#AAAAAA",
  "#555555", "#5555FF", "#55FF55", "#55FFFF",
  "#FF5555", "#FF55FF", "#FFFF55", "#FFFFFF",
];

export interface Host {
  // graphics (c = palette index 0–15; values arrive already rounded and wrapped)
  cls(): void;
  pset(x: number, y: number, c: number): void;
  line(x1: number, y1: number, x2: number, y2: number, c: number): void;
  circle(x: number, y: number, r: number, c: number): void;
  rect(x: number, y: number, w: number, h: number, c: number): void; // filled
  box(x: number, y: number, w: number, h: number, c: number): void; // outline
  text(x: number, y: number, s: string, c: number): void;
  point(x: number, y: number): number;
  present(): void; // copy hidden picture to the visible screen

  // input / output
  inkey(): string; // "" if nothing waiting
  print(s: string): void; // append to console (caller adds "\n" when needed)
  input(prompt: string): Promise<string>;
  sound(freq: number, ms: number): void;
}
