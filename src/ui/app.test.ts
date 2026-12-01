import { describe, expect, it } from "vitest";
import { formatError } from "./app";

describe("error messages on the page", () => {
  it('shows "Line n: message" for an error on a line', () => {
    expect(formatError({ line: 3, message: 'This text has no closing quote (").' })).toBe(
      'Line 3: This text has no closing quote (").',
    );
  });

  it("shows just the message for line 0 (not about any one line)", () => {
    expect(formatError({ line: 0, message: "There is no program to run yet." })).toBe(
      "There is no program to run yet.",
    );
  });
});
