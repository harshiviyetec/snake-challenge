// Owner: Person C. Runs every tests/*.bas headless and checks what it did (CONTRACT §9).
//
// Files for a test called <name> (only the .bas is required):
//   <name>.bas           the program
//   <name>.expected.txt  the exact console output, one line per `say`
//   <name>.pixels.txt    lines of x,y,colour that must match after the run
//   <name>.keys.txt      keys to press, one per line, as the Host sends them ("D", "UP", " ").
//                        The run stops a few frames after the last key is read, so
//                        `forever` programs can be tested.
//
// Until Person A exports createEngine(), every test is skipped and `npm test` stays green.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeErrors, findCreateEngine, runProgram } from "./run-program";

const dir = __dirname;
const programs = readdirSync(dir).filter((f) => f.endsWith(".bas")).map((f) => f.slice(0, -4));
const createEngine = findCreateEngine();

/** Reads tests/<name><ext>, or undefined if it doesn't exist. Line endings normalised. */
function readSide(name: string, ext: string): string | undefined {
  const path = join(dir, name + ext);
  return existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : undefined;
}

function lines(text: string): string[] {
  return text.split("\n").map((l) => l.trim()).filter((l) => l !== "");
}

describe("BASIC test programs", () => {
  for (const name of programs) {
    it.skipIf(!createEngine)(`${name}.bas`, async () => {
      const source = readSide(name, ".bas")!;
      const expected = readSide(name, ".expected.txt");
      const pixels = readSide(name, ".pixels.txt");
      const keysFile = readSide(name, ".keys.txt");
      const keys = keysFile === undefined ? [] : lines(keysFile);

      const result = await runProgram(createEngine!, source, {
        keys,
        framesAfterKeys: keysFile === undefined ? undefined : 3,
      });

      expect(describeErrors(result.compileErrors), "grammar errors").toBe("");
      expect(describeErrors(result.runErrors), "running errors").toBe("");
      expect(result.timedOut, "program did not finish in time").toBe(false);

      if (expected !== undefined) {
        expect(result.host.output.replace(/\r\n/g, "\n").trimEnd()).toBe(expected.trimEnd());
      }

      if (pixels !== undefined) {
        for (const row of lines(pixels)) {
          const [x, y, c] = row.split(",").map(Number);
          const got = result.host.point(x, y);
          if (got !== c) {
            // Show the area around the bad pixel, one hex digit per pixel.
            const around = result.host.snapshot(x - 4, y - 4, 9, 9);
            expect.fail(`pixel ${x},${y}: expected colour ${c}, got ${got}\n${around}`);
          }
        }
      }
    });
  }
});
