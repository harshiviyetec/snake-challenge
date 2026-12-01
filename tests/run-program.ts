// Owner: Person C. Runs one BASIC program headless. Shared by tests/programs.test.ts and
// scripts/bench.ts so both run programs exactly the same way.

import * as engineModule from "../src/engine";
import type { CompileError, Engine } from "../src/engine";
import { HeadlessHost } from "../src/host/headless";

// The runtime yields to the browser with requestAnimationFrame (CONTRACT §8.2). Node has none.
if (typeof globalThis.requestAnimationFrame !== "function") {
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    setImmediate(() => cb(performance.now()));
    return 0;
  }) as typeof requestAnimationFrame;
}

/** Person A's createEngine(), or undefined until the engine exports it. */
export function findCreateEngine(): (() => Engine) | undefined {
  // Looked up by name so this file compiles before Person A adds the export.
  const create: unknown = Reflect.get(engineModule, "createEngine");
  return typeof create === "function" ? (create as () => Engine) : undefined;
}

export interface RunOptions {
  /** Keys INKEY returns, in CONTRACT §4 form ("D", "UP", " "). */
  keys?: string[];
  /** Answers for ask/INPUT. */
  inputs?: string[];
  /**
   * For programs that never end: stop this many frames after the last key was read.
   * Programs that end by themselves never reach it.
   */
  framesAfterKeys?: number;
  /** Give up after this long (ms). The result then has timedOut = true. */
  timeoutMs?: number;
}

export interface RunResult {
  host: HeadlessHost;
  compileErrors: CompileError[];
  runErrors: CompileError[];
  timedOut: boolean;
}

/** A HeadlessHost that stops the engine a few frames after its keys run out. */
class StoppingHost extends HeadlessHost {
  private keysLeft: number;
  private framesLeft: number;
  onDone: () => void = () => {};

  constructor(keys: string[], inputs: string[], framesAfterKeys: number) {
    super({ keys, inputs });
    this.keysLeft = keys.length;
    this.framesLeft = framesAfterKeys;
  }

  override inkey(): string {
    const k = super.inkey();
    if (k !== "") this.keysLeft--;
    return k;
  }

  override present(): void {
    super.present();
    if (this.keysLeft === 0 && --this.framesLeft <= 0) this.onDone();
  }
}

export async function runProgram(create: () => Engine, source: string, options: RunOptions = {}): Promise<RunResult> {
  const engine = create();
  const host = new StoppingHost(options.keys ?? [], options.inputs ?? [], options.framesAfterKeys ?? Infinity);
  const runErrors: CompileError[] = [];
  engine.onError((e) => runErrors.push(e));

  const compileErrors = engine.load(source);
  if (compileErrors.length > 0) return { host, compileErrors, runErrors, timedOut: false };

  host.onDone = () => engine.stop();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    engine.stop();
  }, options.timeoutMs ?? 5000);
  try {
    await engine.run(host);
  } finally {
    clearTimeout(timer);
  }
  return { host, compileErrors, runErrors, timedOut };
}

/** "Line 3: message" — the new contract's error format. */
export function describeErrors(errors: CompileError[]): string {
  return errors.map((e) => `Line ${e.line}: ${e.message}`).join("\n");
}
