// Owner: Person A. Runs compiled code in slices per animation frame; WAIT ends a slice.
// Agreed with Person B and Person C (BASIC Language Contract §6, §8):
// - Errors only go out through onError, once; the engine never prints them (the page does).
// - After `await host.input()` returns, check the stop flag first: Stop during `ask` makes the page
//   answer "", and the program must end quietly without storing it.
// - Keys from host.inkey() are lower-cased, and " " becomes "space".

import type { Host } from "../host/types";
import type { Compiled } from "./codegen";
import type { CompileError } from "./types";

/** How the engine steers a running program: the Stop button sets `stopped`. */
export interface Control {
  stopped: boolean;
  onError(e: CompileError): void;
}

/** For now: shows the screen once and finishes. */
export async function execute(compiled: Compiled, host: Host, control: Control): Promise<void> {
  host.present();
}
