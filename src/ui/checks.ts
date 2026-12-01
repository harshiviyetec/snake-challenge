// Owner: Person B. Small BASIC programs that exercise the page's error band, error messages and
// INPUT box. They are real BASIC, so with the real engine they test the real thing. The first
// line says what should happen; the stand-in self-test (demo-engine.ts) reads it and fakes that.

export const PAGE_CHECKS: Record<string, string> = {
  "Syntax error": `10 REM PAGE CHECK: SYNTAX ERROR IN 30
20 PRINT "THIS LINE IS FINE"
30 PRIMT "THIS ONE HAS A TYPO"
40 END
`,
  "Runtime error": `10 REM PAGE CHECK: DIVISION BY ZERO ERROR IN 40
20 PRINT "COUNTING DOWN..."
30 FOR I=3 TO 0 STEP -1
40   PRINT 12/I
50 NEXT I
60 END
`,
  "INPUT": `10 REM PAGE CHECK: INPUT
20 INPUT "WHAT IS YOUR NAME"; N$
30 INPUT "HOW OLD ARE YOU"; A
40 PRINT "HELLO, "; N$; "! NEXT YEAR YOU WILL BE "; A+1
50 END
`,
};

export type PageCheck =
  | { kind: "error"; message: string; line: number }
  | { kind: "input" };

/** Reads the "REM PAGE CHECK: ..." header, e.g. "SYNTAX ERROR IN 30" or "INPUT". */
export function parsePageCheck(source: string): PageCheck | null {
  const m = /^\s*\d+\s+REM\s+PAGE CHECK:\s*(.+?)\s*$/im.exec(source);
  if (!m) return null;
  const header = m[1].toUpperCase();
  if (header === "INPUT") return { kind: "input" };
  const err = /^(.+) ERROR IN (\d+)$/.exec(header);
  return err ? { kind: "error", message: err[1], line: Number(err[2]) } : null;
}
