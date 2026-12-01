import { describe, expect, it } from "vitest";
import { lex } from "./lexer";
import { parse } from "./parser";

describe("parser (stub)", () => {
  it("gives back an empty program and no errors", () => {
    const { program, errors } = parse(lex('say "hi"').tokens);
    expect(errors).toEqual([]);
    expect(program.main).toEqual([]);
    expect(program.routines.size + program.labels.size).toBe(0);
  });
});
