// Owner: Person A. Tokens → instruction tree (AST), plus every grammar error (at most one per line).
// Line numbers come from the tokens: 1 = first line of the editor.

import type { Program } from "./ast";
import type { Token } from "./lexer";
import type { CompileError } from "./types";

export interface Parsed {
  program: Program;
  errors: CompileError[];
}

/** For now: an empty program and no errors. */
export function parse(tokens: Token[]): Parsed {
  return { program: { main: [], routines: new Map(), labels: new Map() }, errors: [] };
}
