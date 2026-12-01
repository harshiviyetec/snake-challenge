import { describe, expect, it } from "vitest";
import { HeadlessHost } from "../host/headless";
import { compile } from "./codegen";
import { lex } from "./lexer";
import { parse } from "./parser";
import { execute } from "./runtime";

describe("codegen and runtime (stubs)", () => {
  it("runs the whole pipeline and shows the screen once", async () => {
    const host = new HeadlessHost();
    const errors: unknown[] = [];
    const compiled = compile(parse(lex('say "hi"').tokens).program);
    await execute(compiled, host, { stopped: false, onError: (e) => errors.push(e) });
    expect(host.frames).toBe(1);
    expect(errors).toEqual([]);
  });
});
