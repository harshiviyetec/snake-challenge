import { describe, expect, it } from "vitest";
import { HeadlessHost } from "../host/headless";
import { createEngine, type CompileError } from "./index";

/** An engine with its run errors collected in a list. */
function setup() {
  const engine = createEngine();
  const errors: CompileError[] = [];
  engine.onError((e) => errors.push(e));
  return { engine, errors, host: new HeadlessHost() };
}

describe("createEngine smoke test", () => {
  it("loads an empty program, runs it, stops and has no variables", async () => {
    const { engine, errors, host } = setup();
    expect(engine.load("")).toEqual([]);
    await engine.run(host);
    expect(host.frames).toBe(1);
    expect(errors).toEqual([]);
    expect(() => engine.stop()).not.toThrow();
    expect(engine.getVars()).toEqual({});
  });
});

describe("createEngine (skeleton)", () => {
  it("loads a program without errors and runs it", async () => {
    const { engine, errors, host } = setup();
    expect(engine.load('say "hi"')).toEqual([]);
    await engine.run(host);
    expect(host.frames).toBe(1);
    expect(errors).toEqual([]);
  });

  it("returns lexer errors from load, one per line, and then has nothing to run", async () => {
    const { engine, errors, host } = setup();
    expect(engine.load('say "oops\nset x to @ @')).toEqual([
      { line: 1, message: 'This text has no closing quote (").' },
      { line: 2, message: 'I don\'t understand the character "@".' },
    ]);
    await engine.run(host);
    expect(host.frames).toBe(0);
    expect(errors).toEqual([{ line: 0, message: "There is no program to run yet." }]);
  });

  it("reports an error through onError when run before load", async () => {
    const { engine, errors, host } = setup();
    await engine.run(host);
    expect(errors).toHaveLength(1);
  });

  it("can be stopped, and a Stop before Run does not stop the next run", async () => {
    const { engine, host } = setup();
    engine.load("stop");
    engine.stop();
    await engine.run(host);
    expect(host.frames).toBe(1);
  });

  it("has no variables yet", () => {
    expect(createEngine().getVars()).toEqual({});
  });
});
