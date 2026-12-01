// Owner: Person C. Runs every tests/*.bas against its .expected.txt / .pixels.txt (CONTRACT §9).
// Until the engine (A) and HeadlessHost (B) exist, each program is listed as a TODO.

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "vitest";

const dir = __dirname;
const programs = readdirSync(dir).filter((f) => f.endsWith(".bas"));

describe("BASIC test programs", () => {
  for (const file of programs) {
    // TODO(C): load the source, run it with createEngine() + HeadlessHost,
    // compare printed output and listed pixels.
    it.todo(join("tests", file));
  }
});
