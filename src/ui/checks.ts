// Owner: Person B. Small programs in the plain-English language that exercise the page's error
// band, error messages and the box for `ask`. They are real programs, so with the real engine they
// test the real thing. A "note PAGE CHECK:" line says what should happen; until the engine exists,
// the stand-in self-test (demo-engine.ts) reads it and fakes that result.

export const PAGE_CHECKS: Record<string, string> = {
  "Grammar error": `note PAGE CHECK: grammar error on line 3 (the lexer finds it)
say "this line is fine"
say "this one has no closing quote
stop
`,
  "Running error": `note PAGE CHECK: running error on line 4
say "counting down..."
count i from 3 to 0 by -1
  say 12 / i
end
`,
  // TODO(B): check the exact wording of \`ask\` with Person A's language contract.
  "Ask": `note PAGE CHECK: ask
ask "WHAT IS YOUR NAME? " into name
ask "WHERE DO YOU LIVE? " into town
say "HELLO, " + name + " FROM " + town
`,
};

/** The message the self-test uses for the "Running error" check (the real engine has its own). */
export const DIVIDE_BY_ZERO = "You can't divide by zero.";

export type PageCheck = { kind: "running-error"; line: number } | { kind: "ask" };

/** Reads the "note PAGE CHECK: ..." line. Grammar errors need no header: the real lexer finds them. */
export function parsePageCheck(source: string): PageCheck | null {
  const m = /^\s*note\s+PAGE CHECK:\s*(.+?)\s*$/im.exec(source);
  if (!m) return null;
  const header = m[1].toLowerCase();
  if (header === "ask") return { kind: "ask" };
  const err = /^running error on line (\d+)/.exec(header);
  return err ? { kind: "running-error", line: Number(err[1]) } : null;
}
