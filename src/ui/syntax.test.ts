import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { blockIndent, closesBlock, highlight, highlightLine, opensBlock } from "./syntax";

/** The coloured pieces of a line as "class:text", ignoring plain text and spaces. */
const pieces = (line: string) =>
  [...highlightLine(line).matchAll(/<span class="([^"]+)">([^<]*)<\/span>/g)].map(([, c, t]) => `${c}:${t}`);

const strip = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

describe("editor colours", () => {
  it("colours control words, commands, numbers and text", () => {
    expect(pieces('if k is "up" then do turn 0, -1')).toEqual([
      "t-control:if", "t-operator:is", 't-string:"up"', "t-control:then", "t-control:do", "t-name:turn",
      "t-number:0", "t-symbol:,", "t-symbol:-", "t-number:1",
    ]);
  });

  it("colours a note to the end of the line, but not 'note' inside text", () => {
    expect(pieces("set x to 1 note x is 1")).toEqual([
      "t-command:set", "t-control:to", "t-number:1", "t-comment:note x is 1",
    ]);
    expect(pieces('say "a note"')).toEqual(["t-command:say", 't-string:"a note"']);
  });

  it("underlines colour names with their palette number, two-word names included", () => {
    expect(pieces("filled box at 0, 0 size 8 by 8 in light green")).toContain("t-color c10:light green");
    expect(pieces("write \"HI\" at 4, 4 in white")).toContain("t-color c15:white");
  });

  it("follows the Language Contract's words and colour names", () => {
    expect(pieces("use color pink")).toContain("t-color c13:pink");
    expect(pieces("set c to color at x, y")).toEqual(expect.arrayContaining(["t-command:color", "t-command:at"]));
    expect(pieces("wait 0.5 seconds")).toContain("t-command:seconds");
    expect(pieces("wait for next frame")).toEqual(["t-command:wait", "t-command:for", "t-command:next", "t-command:frame"]);
    expect(pieces("if x is at least 5 then leave loop")).toEqual(expect.arrayContaining(["t-operator:least", "t-control:loop"]));
    expect(pieces("set n to sqrt(abs(x))")).toEqual(expect.arrayContaining(["t-command:sqrt", "t-command:abs"]));
  });

  it("marks labels and routine names", () => {
    expect(pieces("gameover:")).toEqual(["t-label:gameover"]);
    expect(pieces("jump to gameover")).toEqual(["t-control:jump", "t-control:to", "t-label:gameover"]);
    expect(pieces("to place_food")).toEqual(["t-control:to", "t-name:place_food"]);
    expect(pieces("repeat while on_snake(fx, fy)")).toContain("t-name:on_snake");
  });

  it("keeps an unfinished text coloured as text", () => {
    expect(pieces('say "oops')).toEqual(["t-command:say", 't-string:"oops']);
  });

  it("escapes HTML and never changes the text itself (so it lines up with the editor)", () => {
    const snake = readFileSync(join(__dirname, "../../programs/snake.bas"), "utf8");
    for (const src of [snake, 'if a < b and c > d then say "<b>&</b>"', "x\n\n  y  "]) {
      expect(strip(highlight(src))).toBe(src);
    }
    expect(highlight("say 1 < 2")).not.toContain("< 2");
  });
});

describe("auto-indent rules", () => {
  it("knows which lines open a block", () => {
    for (const line of ["forever", "count i from 1 to 10", "repeat 3 times", "repeat while x", "to show",
      "to turn a, b", "if grow then", "  otherwise", "otherwise if x then", "if x then note ok"]) {
      expect(opensBlock(line), line).toBe(true);
    }
    for (const line of ['if k is "up" then do turn 0, -1', 'wait until key is "space"', "set x to 1",
      'say "forever"', "end", "do show"]) {
      expect(opensBlock(line), line).toBe(false);
    }
  });

  it("knows end and otherwise close a block", () => {
    expect(closesBlock("  end")).toBe(true);
    expect(closesBlock("otherwise")).toBe(true);
    expect(closesBlock("ending")).toBe(false);
    expect(closesBlock("set x to end_x")).toBe(false);
  });

  it("lines end and otherwise up with the line that opened the block", () => {
    const lines = [
      "forever",          // 0
      "  if grow then",   // 1
      "    add 1 to s",   // 2
      "    otherwise",    // 3  ← should line up with row 1
      "    remove last from xs",
      "    end",          // 5  ← row 1's indent
      "  count i from 1 to 3",
      "    say i",
      "    end",          // 8  ← row 6's indent
      "  end",            // 9  ← row 0's indent
    ];
    expect(blockIndent(lines, 3)).toBe("  ");
    expect(blockIndent(lines, 5)).toBe("  ");
    expect(blockIndent(lines, 8)).toBe("  ");
    expect(blockIndent(lines, 9)).toBe("");
    expect(blockIndent(["say 1", "end"], 1)).toBeNull();
  });
});
