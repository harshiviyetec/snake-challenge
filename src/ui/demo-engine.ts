// Owner: Person B. Stand-in Engine so the screen, keyboard, font and sound can be tried before
// the real engine (Person A) exists. It doesn't run programs: it plays a screen self-test, or fakes
// the result a page-check program asks for (checks.ts), so errors and `ask` can be tried too.
// Grammar errors are real: they come from Person A's lexer.
// app.ts switches to the real createEngine() automatically as soon as src/engine exports it.

import type { CompileError, Engine } from "../engine";
import { lex } from "../engine/lexer";
import type { Host } from "../host/types";
import { DIVIDE_BY_ZERO, parsePageCheck, type PageCheck } from "./checks";

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export class DemoEngine implements Engine {
  private stopped = false;
  private vars: Record<string, unknown> = {};
  private check: PageCheck | null = null;
  private errorCb: (e: CompileError) => void = () => {};

  load(source: string): CompileError[] {
    this.check = parsePageCheck(source);
    return lex(source).errors;
  }

  async run(host: Host): Promise<void> {
    this.stopped = false;
    const c = this.check;
    if (c?.kind === "ask") return this.runAskCheck(host);
    if (c?.kind === "running-error") return this.runErrorCheck(host, c.line);
    return this.runSelfTest(host);
  }

  /** Same output as the "Ask" page check would give with the real engine. */
  private async runAskCheck(host: Host): Promise<void> {
    const name = await host.input("WHAT IS YOUR NAME? ");
    if (this.stopped) return this.stoppedEarly(host);
    const town = await host.input("WHERE DO YOU LIVE? ");
    if (this.stopped) return this.stoppedEarly(host);
    this.vars = { name, town };
    host.print(`HELLO, ${name} FROM ${town}\n`);
  }

  /** Prints a little, then reports a running error, like the "Running error" page check. */
  private async runErrorCheck(host: Host, line: number): Promise<void> {
    host.print("counting down...\n");
    for (const i of [3, 2, 1]) {
      host.print(`${12 / i}\n`);
      await nextFrame();
      if (this.stopped) return this.stoppedEarly(host);
    }
    this.vars = { i: 0 };
    this.errorCb({ line, message: DIVIDE_BY_ZERO });
  }

  private stoppedEarly(host: Host): void {
    host.print("STOPPED\n");
  }

  private async runSelfTest(host: Host): Promise<void> {
    host.print("The engine isn't connected yet, so this is the screen self-test.\n");
    host.print("Arrow keys move the dot, SPACE beeps, STOP ends.\n");

    let x = 160, y = 100, t = 0, beeps = 0;
    while (!this.stopped) {
      for (let k = host.inkey(); k !== ""; k = host.inkey()) {
        if (k === "LEFT") x -= 4;
        else if (k === "RIGHT") x += 4;
        else if (k === "UP") y -= 4;
        else if (k === "DOWN") y += 4;
        else if (k === " ") host.sound(330 + 110 * (beeps++ % 5), 90);
        x = Math.max(2, Math.min(317, x));
        y = Math.max(2, Math.min(197, y));
      }

      host.cls();
      for (let r = 0; r < 9; r++) {
        const radius = (r * 12 + t) % 108;
        host.circle(160, 100, radius, 1 + ((r + (t >> 4)) % 15));
      }
      host.line(0, 100, 319, 100, 4);
      host.rect(0, 0, 320, 34, 0);
      host.text(8, 6, "SCREEN TEST", 15);
      host.text(8, 18, "BASIC SNAKE  320X200", 7);
      for (let c = 0; c < 16; c++) host.rect(176 + c * 9, 8, 8, 18, c);
      host.box(176, 7, 144, 20, 8);
      host.text(8, 186, "ÆØÅ æøå !?#$%&@ 0123456789", 11);
      host.rect(x - 2, y - 2, 5, 5, 14);
      host.present();

      this.vars = { x, y, t };
      t++;
      await nextFrame();
    }
    host.print("STOPPED\n");
  }

  stop(): void {
    this.stopped = true;
  }

  onError(cb: (e: CompileError) => void): void {
    this.errorCb = cb;
  }

  getVars(): Record<string, unknown> {
    return this.vars;
  }
}
