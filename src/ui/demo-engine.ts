// Owner: Person B. Stand-in Engine so the screen, keyboard, font and sound can be tried before
// the real engine (Person A) exists. It ignores the BASIC source and runs a screen self-test.
// app.ts switches to the real createEngine() automatically as soon as src/engine exports it.

import type { CompileError, Engine } from "../engine";
import type { Host } from "../host/types";

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export class DemoEngine implements Engine {
  private stopped = false;
  private vars: Record<string, unknown> = {};

  load(_source: string): CompileError[] {
    return [];
  }

  async run(host: Host): Promise<void> {
    this.stopped = false;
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

      this.vars = { X: x, Y: y, T: t };
      t++;
      await nextFrame();
    }
    host.print("BREAK\n");
  }

  stop(): void {
    this.stopped = true;
  }

  onError(_cb: (e: CompileError) => void): void {
    // The self-test never fails.
  }

  getVars(): Record<string, unknown> {
    return this.vars;
  }
}
