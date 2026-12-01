// Owner: Person A. AST → JavaScript source (resumable pc state machine).
// Loops compile to plain jumps and keep nothing on a runtime stack (a count loop's end value sits in a
// hidden variable), so `jump to` and `give back` can leave any loop with nothing to clean up.
// Snake relies on this: `jump to gameover` from inside count/forever, `give back` from inside count.

import type { Program } from "./ast";

/** What the runtime needs to run a program. */
export interface Compiled {
  code: string; // generated JavaScript; empty for now
}

/** For now: an empty compiled program. */
export function compile(program: Program): Compiled {
  return { code: "" };
}
