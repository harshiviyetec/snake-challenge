import { describe, expect, it } from "vitest";
import { lex } from "./lexer";

/** Tokens as "type:value@line", easy to compare at a glance. */
const show = (src: string) => lex(src).tokens.map((t) => `${t.type}:${t.value}@${t.line}`);

describe("lexer", () => {
  it("splits an instruction into words, numbers and symbols", () => {
    expect(show("set x to 3.5 + .5")).toEqual([
      "word:set@1", "word:x@1", "word:to@1", "num:3.5@1", "sym:+@1", "num:.5@1", "nl:@1", "eof:@1",
    ]);
  });

  it("lower-cases words but keeps text exactly", () => {
    expect(show('SAY "Gledelig JUL på fjorden æøå"')).toEqual([
      "word:say@1", "text:Gledelig JUL på fjorden æøå@1", "nl:@1", "eof:@1",
    ]);
  });

  it("counts every editor line, blank ones and Windows line endings included", () => {
    expect(show("say 1\r\n\r\nnote only a comment\r\n  say 2")).toEqual([
      "word:say@1", "num:1@1", "nl:@1", "word:say@4", "num:2@4", "nl:@4", "eof:@4",
    ]);
  });

  it("ignores everything after note", () => {
    expect(show("set x to 1 note x is 1")).toEqual(["word:set@1", "word:x@1", "word:to@1", "num:1@1", "nl:@1", "eof:@1"]);
  });

  it("reads two-character symbols, labels and notes like C#", () => {
    expect(show("gameover:\nif a <> b or c <= d then play C# for 9")).toEqual([
      "word:gameover@1", "sym::@1", "nl:@1",
      "word:if@2", "word:a@2", "sym:<>@2", "word:b@2", "word:or@2", "word:c@2", "sym:<=@2", "word:d@2",
      "word:then@2", "word:play@2", "word:c@2", "sym:#@2", "word:for@2", "num:9@2", "nl:@2", "eof:@2",
    ]);
  });

  it("keeps names with digits and underscores in one word", () => {
    expect(show("set snake_color2 to light green")[1]).toBe("word:snake_color2@1");
  });

  it("reports text without a closing quote and unknown characters, with their line", () => {
    expect(lex('say 1\nsay "oops\nset x to @').errors).toEqual([
      { line: 2, message: 'This text has no closing quote (").' },
      { line: 3, message: 'I don\'t understand the character "@".' },
    ]);
  });

  it("accepts curly quotes pasted from documents", () => {
    expect(show("say “hi” + \"there”")).toEqual(["word:say@1", "text:hi@1", "sym:+@1", "text:there@1", "nl:@1", "eof:@1"]);
  });

  it("gives friendly hints for common slips, one error per line", () => {
    const messages = lex("if a != b then stop\nset _x to 1\nset æøble to 1").errors;
    expect(messages).toEqual([
      { line: 1, message: 'Use "is not" (or <>) instead of !=.' },
      { line: 2, message: "Names must start with a letter." },
      { line: 3, message: 'Names can only use the letters a to z ("æ" is not one).' },
    ]);
  });

  it("ignores tabs and mixed indentation", () => {
    expect(show("\tif x then\n \t  stop")).toEqual([
      "word:if@1", "word:x@1", "word:then@1", "nl:@1", "word:stop@2", "nl:@2", "eof:@2",
    ]);
  });

  it("puts eof on the line after a trailing newline", () => {
    expect(show("stop\n")).toEqual(["word:stop@1", "nl:@1", "eof:@2"]);
  });

  it("lexes the contract's sum test without errors", () => {
    const src = 'set s to 0\ncount i from 1 to 10\n  add i * i to s\nend\ndo show\nstop\n\nto show\n  say "SUM=" + s\nend\n';
    const { tokens, errors } = lex(src);
    expect(errors).toEqual([]);
    expect(tokens.filter((t) => t.type === "nl").map((t) => t.line)).toEqual([1, 2, 3, 4, 5, 6, 8, 9, 10]);
  });
});
