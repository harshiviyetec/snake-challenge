import { describe, expect, it } from "vitest";
import { KEY_QUEUE_SIZE, Keyboard, keyName } from "./keyboard";

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) =>
  keyName({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...mods });

describe("keyName (CONTRACT §4)", () => {
  it("upper-cases letters, including Nordic ones", () => {
    expect(key("a")).toBe("A");
    expect(key("Z")).toBe("Z");
    expect(key("ø")).toBe("Ø");
  });

  it("passes digits, symbols and space through", () => {
    expect(key("5")).toBe("5");
    expect(key("+")).toBe("+");
    expect(key(" ")).toBe(" ");
  });

  it("names arrows, Enter and Escape", () => {
    expect(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", "Escape"].map((k) => key(k)))
      .toEqual(["UP", "DOWN", "LEFT", "RIGHT", "ENTER", "ESC"]);
  });

  it("ignores keys the program shouldn't see", () => {
    for (const k of ["Tab", "Shift", "Control", "F5", "Backspace", "Dead"]) expect(key(k)).toBeNull();
    expect(key("r", { ctrlKey: true })).toBeNull();
    expect(key("r", { metaKey: true })).toBeNull();
  });

  it("lets AltGr characters through (Ctrl+Alt on Windows)", () => {
    expect(key("@", { ctrlKey: true, altKey: true })).toBe("@");
  });
});

describe("Keyboard queue", () => {
  it("hands out one key per call, then empty strings", () => {
    const kb = new Keyboard();
    kb.push("UP");
    kb.push("A");
    expect([kb.inkey(), kb.inkey(), kb.inkey()]).toEqual(["UP", "A", ""]);
  });

  it("holds at most 8 keys and drops the extras", () => {
    const kb = new Keyboard();
    for (let i = 0; i < 12; i++) kb.push(String(i));
    const got: string[] = [];
    for (let k = kb.inkey(); k !== ""; k = kb.inkey()) got.push(k);
    expect(got).toHaveLength(KEY_QUEUE_SIZE);
    expect(got).toEqual(["0", "1", "2", "3", "4", "5", "6", "7"]);
  });

  it("clear empties the queue", () => {
    const kb = new Keyboard();
    kb.push("A");
    kb.clear();
    expect(kb.inkey()).toBe("");
  });
});
