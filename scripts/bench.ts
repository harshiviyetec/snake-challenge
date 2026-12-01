// Owner: Person C. Runs programs/bench/*.bas headless and prints a row for BENCHMARKS.md
// (CONTRACT §10). Usage: npm run bench -- "what changed"

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describeErrors, findCreateEngine, runProgram } from "../tests/run-program";

const benchDir = join(__dirname, "..", "programs", "bench");
const change = process.argv.slice(2).join(" ") || "(describe the change)";

const createEngine = findCreateEngine();
if (!createEngine) {
  console.log("Benchmarks can't run yet: src/engine doesn't export createEngine() (Person A).");
  process.exit(0);
}

/** Pulls the number in front of a unit like "STMT/S" out of the printed output. */
function rate(output: string, unit: string): string {
  const match = output.match(new RegExp(`([\\d.eE+-]+)\\s*${unit.replace("/", "\\/")}`));
  return match ? Math.round(Number(match[1])).toLocaleString("en-US") : "?";
}

let output = "";
for (const file of readdirSync(benchDir).filter((f) => f.endsWith(".bas")).sort()) {
  const source = readFileSync(join(benchDir, file), "utf8");
  const result = await runProgram(createEngine, source, { timeoutMs: 120_000 });
  console.log(`--- ${file}`);
  if (result.compileErrors.length || result.runErrors.length) {
    console.log(describeErrors([...result.compileErrors, ...result.runErrors]));
    continue;
  }
  if (result.timedOut) console.log("(stopped after 120 s)");
  console.log(result.host.output.trimEnd());
  output += result.host.output;
}

const now = new Date();
const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
console.log("\nAdd this row to BENCHMARKS.md:");
const mandel = output.match(/MANDELBROT:\s*([\d.eE+-]+)/);
const mandelSeconds = mandel ? Number(mandel[1]).toFixed(2) : "?";
console.log(`| ${time} | ${change} | ${rate(output, "STMT/S")} | ${rate(output, "PX/S")} | ${mandelSeconds} |`);
