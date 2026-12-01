import { describe, expect, it } from "vitest";
import { lex } from "../engine/lexer";
import { PAGE_CHECKS, parsePageCheck } from "./checks";

describe("page checks", () => {
  it("reads what the running-error and ask checks expect", () => {
    expect(parsePageCheck(PAGE_CHECKS["Running error"])).toEqual({ kind: "running-error", line: 4 });
    expect(parsePageCheck(PAGE_CHECKS["Ask"])).toEqual({ kind: "ask" });
  });

  it("ignores ordinary programs", () => {
    expect(parsePageCheck('note SNAKE\nsay "hi"\n')).toBeNull();
    expect(parsePageCheck("note PAGE CHECK: something else\n")).toBeNull();
  });

  it("has a grammar error the lexer finds on line 3, and no others", () => {
    expect(lex(PAGE_CHECKS["Grammar error"]).errors).toEqual([
      { line: 3, message: 'This text has no closing quote (").' },
    ]);
    expect(lex(PAGE_CHECKS["Running error"]).errors).toEqual([]);
    expect(lex(PAGE_CHECKS["Ask"]).errors).toEqual([]);
  });

  it("points the running error at the line that divides", () => {
    const source = PAGE_CHECKS["Running error"];
    const check = parsePageCheck(source);
    expect(check?.kind).toBe("running-error");
    if (check?.kind === "running-error") expect(source.split("\n")[check.line - 1]).toContain("12 / i");
  });
});
