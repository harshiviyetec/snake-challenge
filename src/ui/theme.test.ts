import { describe, expect, it } from "vitest";
import { otherTheme, pickTheme, savedTheme, THEME_KEY } from "./theme";

const storage = (value: string | null) => ({ getItem: (k: string) => (k === THEME_KEY ? value : null) });

describe("theme choice", () => {
  it("follows the system until the viewer picks a theme", () => {
    expect(pickTheme(null, true)).toBe("light");
    expect(pickTheme(null, false)).toBe("dark");
  });

  it("lets the viewer's saved choice win over the system", () => {
    expect(pickTheme("dark", true)).toBe("dark");
    expect(pickTheme("light", false)).toBe("light");
  });

  it("reads only valid saved values, and survives blocked storage", () => {
    expect(savedTheme(storage("light"))).toBe("light");
    expect(savedTheme(storage("dark"))).toBe("dark");
    expect(savedTheme(storage("purple"))).toBeNull();
    expect(savedTheme(storage(null))).toBeNull();
    expect(savedTheme(null)).toBeNull();
    expect(savedTheme({ getItem: () => { throw new Error("blocked"); } })).toBeNull();
  });

  it("toggles between the two themes", () => {
    expect(otherTheme("light")).toBe("dark");
    expect(otherTheme("dark")).toBe("light");
  });
});
