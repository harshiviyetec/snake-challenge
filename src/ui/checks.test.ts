import { describe, expect, it } from "vitest";
import { PAGE_CHECKS, parsePageCheck } from "./checks";

describe("page checks", () => {
  it("reads what each built-in check expects", () => {
    expect(parsePageCheck(PAGE_CHECKS["Syntax error"])).toEqual({ kind: "error", message: "SYNTAX", line: 30 });
    expect(parsePageCheck(PAGE_CHECKS["Runtime error"])).toEqual({ kind: "error", message: "DIVISION BY ZERO", line: 40 });
    expect(parsePageCheck(PAGE_CHECKS["INPUT"])).toEqual({ kind: "input" });
  });

  it("ignores ordinary programs", () => {
    expect(parsePageCheck('10 REM SNAKE\n20 PRINT "HI"\n')).toBeNull();
    expect(parsePageCheck("10 REM PAGE CHECK: SOMETHING ELSE\n")).toBeNull();
  });

  it("points each error check at a line that exists in the program", () => {
    for (const source of Object.values(PAGE_CHECKS)) {
      const check = parsePageCheck(source);
      if (check?.kind === "error") expect(source).toMatch(new RegExp(`^${check.line} `, "m"));
    }
  });
});
