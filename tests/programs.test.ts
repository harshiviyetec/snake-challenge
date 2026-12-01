// Owner: Person C. Runs every tests/*.bas headless and checks what it did (CONTRACT §9).
//
// Files for a test called <name> (only the .bas is required):
//   <name>.bas           the program
//   <name>.expected.txt  the exact console output, one line per `say`
//   <name>.pixels.txt    lines of x,y,colour that must match after the run
//   <name>.keys.txt      keys to press, one per line, as the Host sends them ("D", "UP", " ").
//                        The run stops a few frames after the last key is read, so
//                        `forever` programs can be tested.
//   <name>.errors.txt    the errors the program must give, one "Line <n>: <message>" per line,
//                        grammar errors first. Without this file, any error fails the test.
//
// Until Person A exports createEngine(), every test is skipped and `npm test` stays green.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeErrors, findCreateEngine, runProgram } from "./run-program";

const dir = __dirname;
const programsDir = join(dir, "..", "programs");
const tests = readdirSync(dir).filter((f) => f.endsWith(".bas")).map((f) => f.slice(0, -4));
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
  for (const name of tests) {
    it.skipIf(!createEngine)(`${name}.bas`, async () => {
      const source = readSide(name, ".bas")!;
      const expected = readSide(name, ".expected.txt");
      const pixels = readSide(name, ".pixels.txt");
      const keysFile = readSide(name, ".keys.txt");
      const errorsFile = readSide(name, ".errors.txt");
      const keys = keysFile === undefined ? [] : lines(keysFile);

      const result = await runProgram(createEngine!, source, {
        keys,
        framesAfterKeys: keysFile === undefined ? undefined : 3,
      });

      const errors = describeErrors([...result.compileErrors, ...result.runErrors]);
      expect(errors, "errors").toBe(errorsFile === undefined ? "" : lines(errorsFile).join("\n"));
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

describe("programs/ folder", () => {
  const files = readdirSync(programsDir, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".bas"));

  for (const file of files) {
    it.skipIf(!createEngine)(`${file.replace(/\\/g, "/")} has no grammar errors`, () => {
      const source = readFileSync(join(programsDir, file), "utf8");
      expect(describeErrors(createEngine!().load(source))).toBe("");
    });
  }
});

describe("snake.bas", () => {
  const source = () => readFileSync(join(programsDir, "snake.bas"), "utf8");

  it.skipIf(!createEngine)("starts on space, then crashes into the top wall", async () => {
    // Space starts the game. The snake starts at row 12 heading right; UP sends it
    // into the top wall after 13 moves, which shows the game-over message.
    const result = await runProgram(createEngine!, source(), { keys: [" ", "UP"], framesAfterKeys: 30 });

    expect(describeErrors([...result.compileErrors, ...result.runErrors])).toBe("");
    const written = result.host.texts.map((t) => t.s);
    expect(written).toContain("SNAKE");
    expect(written.some((s) => s.startsWith("SCORE "))).toBe(true);
    expect(written).toContain("GAME OVER - press space");
  });

  it.skipIf(!createEngine)("draws the snake in snake_color on the 8x8 grid", async () => {
    // One frame after starting: the head is at cell (21, 12) → pixels from (168, 96).
    const result = await runProgram(createEngine!, source(), { keys: [" "], framesAfterKeys: 2 });

    expect(describeErrors([...result.compileErrors, ...result.runErrors])).toBe("");
    expect(result.host.point(168 + 4, 96 + 4)).toBe(10); // light green, the default snake_color
  });
});
