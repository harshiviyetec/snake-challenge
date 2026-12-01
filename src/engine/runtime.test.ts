import { describe, expect, it } from "vitest";
import { HeadlessHost } from "../host/headless";
import { compile } from "./codegen";
import { lex } from "./lexer";
import { parse } from "./parser";
import { execute, type Control } from "./runtime";

async function run(src: string, host = new HeadlessHost(), control?: Partial<Control>) {
  const errors: unknown[] = [];
  const c: Control = { stopped: false, onError: (e) => errors.push(e), ...control };
  const parsed = parse(lex(src).tokens);
  expect(parsed.errors).toEqual([]);
  await execute(compile(parsed.program), host, c);
  return { host, errors, control: c };
}

describe("codegen and runtime", () => {
  it("runs say and shows the screen once at the end", async () => {
    const { host, errors } = await run('say "hi"');
    expect(host.output).toBe("hi\n");
    expect(host.frames).toBe(1);
    expect(errors).toEqual([]);
  });

  it("prints decimals without float noise", async () => {
    const { host } = await run("say 0.1 + 0.2\nsay 0.0651000000089\nsay 1 / 3\nsay 13305613.3031");
    expect(host.output).toBe("0.3\n0.0651\n0.333333333\n13305613.3\n");
  });

  it("gives the line of a running error", async () => {
    const { errors } = await run("say 1\nsay 1 / 0");
    expect(errors).toEqual([{ line: 2, message: "Can't divide by zero." }]);
  });

  it("does not freeze on a loop without wait, and can be stopped", async () => {
    const host = new HeadlessHost();
    const control: Control = { stopped: false, onError: () => {} };
    const p = execute(compile(parse(lex("forever\n  add 1 to x\nend").tokens).program), host, control);
    await new Promise((r) => setTimeout(r, 60));
    control.stopped = true;
    await p;
    expect(host.frames).toBeGreaterThan(1);
    expect(control.vars?.().x).toBeGreaterThan(0);
  });

  it("asks, stores numbers as numbers, and lower-cases keys", async () => {
    const host = new HeadlessHost({ inputs: ["41"], keys: [" ", "UP"] });
    const { errors } = await run('ask "n? " into n\nsay n + 1\nsay key\nsay key\nsay key = ""', host);
    expect(errors).toEqual([]);
    expect(host.output).toBe("n? 41\n42\nspace\nup\nyes\n");
  });

  it("routines keep their own count variable and can give back from inside a loop", async () => {
    const src = "count i from 1 to 2\n  say find(3)\nend\nto find n\n  count i from 1 to 10\n    if i = n then give back i\n  end\nend";
    const { host } = await run(src);
    expect(host.output).toBe("3\n3\n");
  });
});
