// Owner: Person A. Public entry point of the engine: lexer → parser → codegen → runtime.

import type { Host } from "../host/types";
import { compile, type Compiled } from "./codegen";
import { lex } from "./lexer";
import { parse } from "./parser";
import { execute, type Control } from "./runtime";
import type { CompileError, Engine } from "./types";

export type { Engine, CompileError } from "./types";

/** Line 0 = not tied to a line of the program. */
const NOTHING_LOADED: CompileError = { line: 0, message: "There is no program to run yet." };

export function createEngine(): Engine {
  let compiled: Compiled | null = null;
  let control: Control = { stopped: true, onError: () => {} };
  let report: (e: CompileError) => void = () => {};

  return {
    load(source) {
      const lexed = lex(source);
      const parsed = parse(lexed.tokens);
      const errors = firstPerLine([...lexed.errors, ...parsed.errors]);
      compiled = errors.length ? null : compile(parsed.program);
      return errors;
    },

    async run(host: Host) {
      control = { stopped: false, onError: report }; // fresh each run, so an old Stop can't end it
      if (compiled) await execute(compiled, host, control);
      else report(NOTHING_LOADED);
    },

    stop() {
      control.stopped = true;
    },

    onError(cb) {
      report = cb;
    },

    getVars() {
      return control.vars?.() ?? {};
    },
  };
}

/** Keeps the first error of each line, sorted by line. */
function firstPerLine(errors: CompileError[]): CompileError[] {
  const byLine = new Map<number, CompileError>();
  for (const e of errors) if (!byLine.has(e.line)) byLine.set(e.line, e);
  return [...byLine.values()].sort((a, b) => a.line - b.line);
}
