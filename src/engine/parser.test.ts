import { describe, expect, it } from "vitest";
import { lex } from "./lexer";
import { parse } from "./parser";

const errorsOf = (src: string) => parse(lex(src).tokens).errors;

describe("parser", () => {
  it("turns say into a say instruction", () => {
    const { program, errors } = parse(lex('say "hi"').tokens);
    expect(errors).toEqual([]);
    expect(program.main).toEqual([{ kind: "say", value: { kind: "lit", value: "hi" }, line: 1 }]);
  });

  it("collects routines and labels apart from the main program", () => {
    const { program, errors } = parse(lex("start:\ndo hi\nto hi\n  say 1\nend").tokens);
    expect(errors).toEqual([]);
    expect([...program.routines.keys()]).toEqual(["hi"]);
    expect(program.labels.get("start")).toBe(1);
  });

  it("gives -2 ^ 2 as -(2 ^ 2) and reads 'is at least'", () => {
    const { program } = parse(lex("set x to -2 ^ 2\nif x is at least 1 then stop").tokens);
    expect(program.main[0]).toMatchObject({ value: { kind: "unary", op: "-", arg: { op: "^" } } });
    expect(program.main[1]).toMatchObject({ cond: { op: ">=" } });
  });

  it("knows pink as light magenta (13)", () => {
    const { program, errors } = parse(lex("dot at 1, 1 in pink\nset c to pink").tokens);
    expect(errors).toEqual([]);
    expect(program.main[0]).toMatchObject({ color: { kind: "lit", value: 13 } });
    expect(program.main[1]).toMatchObject({ value: { kind: "lit", value: 13 } });
  });

  it("reports every bad line, once each", () => {
    expect(errorsOf("set x 5\nsya 1\nsay 1")).toEqual([
      { line: 1, message: '"set" needs "to", like: set x to 5' },
      { line: 2, message: 'I don\'t know the word "sya". Did you mean "say"?' },
    ]);
  });

  it("keeps labels and jumps out of routines", () => {
    expect(errorsOf("to f\n  jump to x\nend\nx:")).toEqual([
      { line: 2, message: '"jump to" only works in the main program, not inside a routine.' },
    ]);
  });
});
