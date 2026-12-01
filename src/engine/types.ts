// Owner: Person A. The plug between UI and Brain — CONTRACT.md §8.2.
// Do not change without agreement from the whole team.

import type { Host } from "../host/types";

export interface CompileError {
  line: number;
  message: string;
}

export interface Engine {
  load(source: string): CompileError[]; // [] = OK; errors listed for every bad line
  run(host: Host): Promise<void>; // resolves on END/STOP/error
  stop(): void; // stop button
  onError(cb: (e: CompileError) => void): void;
  getVars(): Record<string, unknown>; // for a variable watch (Tier 4)
}
