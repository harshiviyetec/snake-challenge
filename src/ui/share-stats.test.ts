import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeProgram, encodeProgram, HASH_PREFIX, programFromHash, shareUrl } from "./share";
import { formatSeconds, RunStats } from "./stats";

describe("share links", () => {
  const snake = readFileSync(join(__dirname, "../../programs/snake.bas"), "utf8");

  it("round-trips a program exactly, æøå and quotes included", async () => {
    for (const src of [snake, 'say "Gledelig jul på fjorden æøå ÆØÅ"', "", "note \"quotes\" & <tags>\n\n  indented"]) {
      expect(await decodeProgram(await encodeProgram(src))).toBe(src);
    }
  });

  it("makes URL-safe links, and compresses Snake well below its size", async () => {
    const token = await encodeProgram(snake);
    expect(token).toMatch(/^[zu]\.[A-Za-z0-9_-]*$/);
    expect(token.length).toBeLessThan(snake.length);
  });

  it("builds a link on the current page and reads it back from the hash", async () => {
    const url = await shareUrl("file:///D:/demo/dist/index.html#old", "say 1");
    expect(url.startsWith("file:///D:/demo/dist/index.html" + HASH_PREFIX)).toBe(true);
    expect(await programFromHash(url.slice(url.indexOf("#")))).toBe("say 1");
  });

  it("ignores hashes that aren't share links, and broken links", async () => {
    expect(await programFromHash("")).toBeNull();
    expect(await programFromHash("#section")).toBeNull();
    expect(await programFromHash("#p=z.!!!")).toBeNull();
    expect(await programFromHash("#p=x.abc")).toBeNull();
  });
});

describe("run stats", () => {
  it("counts frames per second over about the last second", () => {
    const s = new RunStats();
    s.start(0, 100);
    let sample = s.sample(500, 130);
    expect(sample).toEqual({ fps: 60, seconds: 0.5, frames: 30 });
    for (let t = 1000, f = 160; t <= 3000; t += 500, f += 15) sample = s.sample(t, f);
    expect(sample.fps).toBe(30); // slowed to 15 frames per half second
    expect(sample.frames).toBe(60 + 4 * 15);
  });

  it("gives no fps number for a run too short to measure", () => {
    const s = new RunStats();
    s.start(0, 0);
    expect(s.sample(6, 2)).toEqual({ fps: null, seconds: 0.006, frames: 2 });
  });

  it("formats run time", () => {
    expect(formatSeconds(7.25)).toBe("7.2 s");
    expect(formatSeconds(75)).toBe("1:15");
  });
});
