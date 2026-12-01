// Owner: Person A. Tokens → instruction tree (AST), plus every grammar error (at most one per line).
// Line numbers come from the tokens: 1 = first line of the editor.

import type { BinaryOp, End, Expr, Program, Routine, Shape, Stmt, Target } from "./ast";
import type { Token } from "./lexer";
import type { CompileError } from "./types";

export interface Parsed {
  program: Program;
  errors: CompileError[];
}

/** Words that start an instruction. Order matters for "Did you mean" ties. */
export const STATEMENT_WORDS = [
  "say", "set", "ask", "if", "count", "repeat", "forever", "leave", "do", "give", "jump", "stop",
  "make", "add", "take", "put", "remove", "clear", "dot", "line", "circle", "box", "filled", "write",
  "use", "wait", "sound", "beep", "play", "end", "otherwise", "to",
];

/** Colour names → palette number (CONTRACT §2). Two-word names are "light x" / "dark x". */
export const COLORS: Record<string, number> = {
  black: 0, blue: 1, green: 2, cyan: 3, red: 4, magenta: 5, brown: 6, grey: 7, gray: 7,
  pink: 13, yellow: 14, white: 15, // pink = light magenta, #FF55FF
};
const LIGHT: Record<string, number> = { grey: 7, gray: 7, blue: 9, green: 10, cyan: 11, red: 12, magenta: 13 };
const DARK: Record<string, number> = { grey: 8, gray: 8 };

/** Built-in functions used as name(args): name → [min args, max args]. */
export const BUILTINS: Record<string, [number, number]> = {
  upper: [1, 1], lower: [1, 1], part: [2, 3], first: [2, 2], last: [2, 2], round: [1, 1],
  abs: [1, 1], sqrt: [1, 1], sin: [1, 1], cos: [1, 1], tan: [1, 1], atan: [1, 1], floor: [1, 1],
  ceil: [1, 1], min: [2, 2], max: [2, 2], text: [1, 1], number: [1, 1], random: [1, 2], int: [1, 1],
};

/** Words that can't be used as names. */
const RESERVED = new Set([
  ...STATEMENT_WORDS, "then", "times", "until", "while", "from", "by", "back", "into", "ms", "list",
  "with", "of", "item", "length", "key", "time", "random", "yes", "no", "and", "or", "not", "is",
  "mod", "contains", "note", "light", "dark", ...Object.keys(COLORS),
]);

class ParseError extends Error {
  constructor(readonly line: number, message: string) {
    super(message);
  }
}

interface Ctx {
  routine: boolean;
  loops: number;
  top: boolean; // top level of the main program (labels allowed)
}

interface CallRef { name: string; args: number; line: number }

export function parse(tokens: Token[]): Parsed {
  return new Parser(tokens).run();
}

class Parser {
  private pos = 0;
  private errors: CompileError[] = [];
  private routines = new Map<string, Routine>();
  private labels = new Map<string, number>();
  private jumps: { label: string; line: number }[] = [];
  private calls: CallRef[] = [];
  private hidden = 0;

  constructor(private tokens: Token[]) {}

  run(): Parsed {
    const main = this.block({ routine: false, loops: 0, top: true }, []).body;
    for (const j of this.jumps)
      if (!this.labels.has(j.label)) this.errors.push({ line: j.line, message: `There is no label called "${j.label}".` });
    for (const c of this.calls) {
      const r = this.routines.get(c.name);
      if (!r) {
        if (!(c.name in BUILTINS)) this.errors.push({ line: c.line, message: `There is no routine called "${c.name}".` });
        continue;
      }
      if (r.params.length !== c.args) {
        const n = r.params.length;
        this.errors.push({ line: c.line, message: `"${c.name}" needs ${n} value${n === 1 ? "" : "s"}, but got ${c.args}.` });
      }
    }
    return { program: { main, routines: this.routines, labels: this.labels }, errors: this.errors };
  }

  // ---- tokens -----------------------------------------------------------------

  private get t(): Token {
    return this.tokens[this.pos];
  }
  private next(): Token {
    return this.tokens[this.pos++];
  }
  private peekAt(n: number): Token {
    return this.tokens[Math.min(this.pos + n, this.tokens.length - 1)];
  }
  private isWord(w?: string, tok = this.t): boolean {
    return tok.type === "word" && (w === undefined || tok.value === w);
  }
  private isSym(s: string, tok = this.t): boolean {
    return tok.type === "sym" && tok.value === s;
  }
  private atLineEnd(): boolean {
    return this.t.type === "nl" || this.t.type === "eof";
  }
  private acceptWord(w: string): boolean {
    if (this.isWord(w)) {
      this.pos++;
      return true;
    }
    return false;
  }
  private acceptSym(s: string): boolean {
    if (this.isSym(s)) {
      this.pos++;
      return true;
    }
    return false;
  }
  private fail(message: string, line = this.t.line): never {
    throw new ParseError(line, message);
  }
  private needWord(w: string, message: string): void {
    if (!this.acceptWord(w)) this.fail(message);
  }
  private needSym(s: string, message: string): void {
    if (!this.acceptSym(s)) this.fail(message);
  }
  private endLine(): void {
    if (this.t.type === "nl") this.pos++;
    else if (this.t.type !== "eof") this.fail(`I don't understand "${this.describe(this.t)}" here.`);
  }
  private skipLine(): void {
    while (this.t.type !== "nl" && this.t.type !== "eof") this.pos++;
    if (this.t.type === "nl") this.pos++;
  }
  private describe(tok: Token): string {
    return tok.type === "text" ? `"${tok.value}"` : tok.value;
  }

  /** A new name for set/count/make/ask/to: not a special word. */
  private name(what = "a name"): string {
    const tok = this.t;
    if (tok.type !== "word") this.fail(`I expected ${what} here.`);
    if (RESERVED.has(tok.value)) this.fail(`"${tok.value}" is a special word, pick another name.`);
    this.pos++;
    return tok.value;
  }

  // ---- blocks -----------------------------------------------------------------

  /** Statements until `end` / `otherwise` (when allowed) or the end of the program. */
  private block(ctx: Ctx, stops: string[]): { body: Stmt[]; stop: string | null } {
    const body: Stmt[] = [];
    while (this.t.type !== "eof") {
      if (this.t.type === "nl") {
        this.pos++;
        continue;
      }
      const tok = this.t;
      if (this.isWord("end")) {
        if (stops.includes("end")) {
          this.skipLine(); // "end", "end if", "end repeat"…
          return { body, stop: "end" };
        }
        this.errors.push({ line: tok.line, message: `This "end" has nothing to close.` });
        this.skipLine();
        continue;
      }
      if (this.isWord("otherwise") && stops.includes("otherwise")) return { body, stop: "otherwise" };
      try {
        if (this.isWord("to") && this.peekAt(1).type === "word") {
          if (!ctx.top) this.fail(`Make routines with "to" outside of other blocks and routines.`);
          this.routine();
          continue;
        }
        body.push(...this.statementLine(ctx));
      } catch (e) {
        if (!(e instanceof ParseError)) throw e;
        this.errors.push({ line: e.line, message: e.message });
        this.skipLine();
      }
    }
    return { body, stop: null };
  }

  private closed(stop: string | null, word: string, line: number): void {
    if (stop === null) this.errors.push({ line, message: `"${word}" here has no matching "end".` });
  }

  private routine(): void {
    const line = this.next().line; // "to"
    const name = this.name("the routine's name");
    if (name in BUILTINS) this.fail(`"${name}" is already a built-in, pick another name.`);
    if (this.routines.has(name)) this.fail(`There is already a routine called "${name}".`);
    const params: string[] = [];
    const paren = this.acceptSym("(");
    while (!this.atLineEnd() && !this.isSym(")")) {
      params.push(this.name("a name for the value"));
      this.acceptSym(",");
    }
    if (paren) this.needSym(")", `This "(" has no ")".`);
    this.endLine();
    const routine: Routine = { name, params, body: [], line };
    this.routines.set(name, routine);
    const { body, stop } = this.block({ routine: true, loops: 0, top: false }, ["end"]);
    routine.body = body;
    this.closed(stop, "to", line);
  }

  // ---- statements -------------------------------------------------------------

  /** One line: a simple statement, a label or a block statement (which reads its own lines). */
  private statementLine(ctx: Ctx): Stmt[] {
    const tok = this.t;
    const line = tok.line;
    // label:
    if (tok.type === "word" && this.isSym(":", this.peekAt(1)) && this.peekAt(2).type !== "word") {
      if (!ctx.top) this.fail("Labels can only be in the main program, not inside a block or routine.");
      this.pos += 2;
      this.endLine();
      if (this.labels.has(tok.value)) this.fail(`There is already a label called "${tok.value}".`, line);
      this.labels.set(tok.value, line);
      return [{ kind: "label", name: tok.value, line }];
    }
    if (tok.type === "word") {
      switch (tok.value) {
        case "if": return [this.ifStmt(ctx)];
        case "count": return [this.countStmt(ctx)];
        case "repeat": return [this.repeatStmt(ctx)];
        case "forever": {
          this.pos++;
          this.endLine();
          const { body, stop } = this.block({ ...ctx, top: false, loops: ctx.loops + 1 }, ["end"]);
          this.closed(stop, "forever", line);
          return [{ kind: "while", cond: { kind: "lit", value: true }, body, line }];
        }
      }
    }
    const stmts = this.simple(ctx);
    this.endLine();
    return stmts;
  }

  private ifStmt(ctx: Ctx): Stmt {
    const line = this.next().line; // "if"
    const cond = this.expr();
    this.needWord("then", `"if" needs "then", like: if x is 5 then say "five"`);
    if (!this.atLineEnd()) {
      const then = this.simple(ctx);
      let otherwise: Stmt[] = [];
      if (this.acceptWord("otherwise")) otherwise = this.simple(ctx);
      this.endLine();
      return { kind: "if", cond, then, else: otherwise, line };
    }
    this.endLine();
    return this.ifBlock(ctx, cond, line, line);
  }

  /** The rest of a block `if` after its `then`: body, `otherwise [if]`, `end`. */
  private ifBlock(ctx: Ctx, cond: Expr, line: number, firstLine: number): Stmt {
    const inner = { ...ctx, top: false };
    const then = this.block(inner, ["end", "otherwise"]);
    let otherwise: Stmt[] = [];
    if (then.stop === "otherwise") {
      const oLine = this.next().line;
      if (this.acceptWord("if")) {
        const c = this.expr();
        this.needWord("then", `"otherwise if" needs "then".`);
        this.endLine();
        otherwise = [this.ifBlock(ctx, c, oLine, firstLine)];
      } else {
        this.endLine();
        const rest = this.block(inner, ["end"]);
        this.closed(rest.stop, "if", firstLine);
        otherwise = rest.body;
      }
    } else this.closed(then.stop, "if", firstLine);
    return { kind: "if", cond, then: then.body, else: otherwise, line };
  }

  private countStmt(ctx: Ctx): Stmt {
    const line = this.next().line;
    const name = this.name("a name to count with");
    this.needWord("from", `"count" needs "from", like: count i from 1 to 10`);
    const from = this.expr();
    this.needWord("to", `"count" needs "to", like: count i from 1 to 10`);
    const to = this.expr();
    const by: Expr = this.acceptWord("by") ? this.expr() : { kind: "lit", value: 1 };
    this.endLine();
    const { body, stop } = this.block({ ...ctx, top: false, loops: ctx.loops + 1 }, ["end"]);
    this.closed(stop, "count", line);
    return { kind: "count", name, from, to, by, body, line };
  }

  private repeatStmt(ctx: Ctx): Stmt {
    const line = this.next().line;
    let make: (body: Stmt[]) => Stmt;
    if (this.acceptWord("until")) {
      const c = this.expr();
      make = (body) => ({ kind: "while", cond: { kind: "unary", op: "not", arg: c }, body, line });
    } else if (this.acceptWord("while")) {
      const c = this.expr();
      make = (body) => ({ kind: "while", cond: c, body, line });
    } else {
      const n = this.expr();
      this.needWord("times", `"repeat" needs "times", "until" or "while", like: repeat 3 times`);
      const name = `$r${++this.hidden}`;
      make = (body) => ({ kind: "count", name, from: { kind: "lit", value: 1 }, to: n, by: { kind: "lit", value: 1 }, body, line });
    }
    this.endLine();
    const { body, stop } = this.block({ ...ctx, top: false, loops: ctx.loops + 1 }, ["end"]);
    this.closed(stop, "repeat", line);
    return make(body);
  }

  /** A one-line statement (also used after `then` on the same line). */
  private simple(ctx: Ctx): Stmt[] {
    const tok = this.t;
    const line = tok.line;
    if (tok.type !== "word") this.fail(`A line must start with an instruction, like say or set.`);
    const w = tok.value;
    if (!STATEMENT_WORDS.includes(w) || w === "end" || w === "otherwise" || w === "to") {
      if (w === "end" || w === "otherwise") this.fail(`"${w}" must be on its own line.`);
      if (this.isSym(":", this.peekAt(1))) this.fail("Labels must be on their own line.");
      const guess = suggest(w);
      this.fail(`I don't know the word "${w}".` + (guess ? ` Did you mean "${guess}"?` : ""));
    }
    if (["if", "count", "repeat", "forever"].includes(w))
      this.fail(`"${w}" must start its own line here.`);
    this.pos++;
    switch (w) {
      case "say":
        return [{ kind: "say", value: this.expr(), line }];
      case "set": {
        const target = this.target();
        this.needWord("to", `"set" needs "to", like: set x to 5`);
        return [{ kind: "set", target, value: this.expr(), line }];
      }
      case "ask": {
        const prompt = this.expr();
        this.needWord("into", `"ask" needs "into", like: ask "Name? " into name`);
        return [{ kind: "ask", prompt, target: this.target(), line }];
      }
      case "add": {
        const value = this.expr();
        this.needWord("to", `"add" needs "to", like: add 1 to score`);
        const end = this.listEnd();
        if (end) return [{ kind: "list", op: "add", list: this.listName(), at: end, value, line }];
        const target = this.target();
        return [{ kind: "set", target, value: { kind: "binary", op: "+", left: target, right: value }, line }];
      }
      case "take": {
        const value = this.expr();
        this.needWord("from", `"take" needs "from", like: take 1 from lives`);
        const target = this.target();
        return [{ kind: "set", target, value: { kind: "binary", op: "-", left: target, right: value }, line }];
      }
      case "put": {
        const value = this.expr();
        this.needWord("at", `"put" needs "at", like: put 5 at start of xs`);
        const end = this.listEnd();
        if (!end) this.fail(`"put" needs "start of" or "end of", like: put 5 at start of xs`);
        return [{ kind: "list", op: "add", list: this.listName(), at: end, value, line }];
      }
      case "remove": {
        let at: End;
        if (this.acceptWord("first")) at = "start";
        else if (this.acceptWord("last")) at = "end";
        else this.fail(`"remove" needs "first" or "last", like: remove last from xs`);
        this.needWord("from", `"remove" needs "from", like: remove last from xs`);
        return [{ kind: "list", op: "remove", list: this.listName(), at, line }];
      }
      case "make": {
        this.needWord("list", `"make" needs "list", like: make list xs with 1, 2, 3`);
        const list = this.name("a name for the list");
        const values: Expr[] = [];
        if (this.acceptWord("with")) values.push(...this.exprList());
        return [{ kind: "list", op: "make", list, values, line }];
      }
      case "leave":
        this.needWord("loop", `Write "leave loop".`);
        if (ctx.loops === 0) this.fail(`"leave loop" only works inside a loop.`, line);
        return [{ kind: "leave", line }];
      case "do": {
        const name = this.t.value;
        if (this.t.type !== "word") this.fail(`"do" needs a routine name, like: do place_food`);
        this.pos++;
        let args: Expr[] = [];
        if (this.acceptSym("(")) {
          if (!this.isSym(")")) args = this.exprList();
          this.needSym(")", `This "(" has no ")".`);
        } else if (!this.atLineEnd() && !this.isWord("otherwise")) args = this.exprList();
        this.calls.push({ name, args: args.length, line });
        return [{ kind: "do", call: { kind: "call", name, args }, line }];
      }
      case "give": {
        this.needWord("back", `Write "give back", like: give back x * 2`);
        if (!ctx.routine) this.fail(`"give back" only works inside a routine.`, line);
        return [{ kind: "give", value: this.expr(), line }];
      }
      case "jump": {
        this.needWord("to", `Write "jump to", like: jump to gameover`);
        if (ctx.routine) this.fail(`"jump to" only works in the main program, not inside a routine.`, line);
        if (this.t.type !== "word") this.fail(`"jump to" needs a label name, like: jump to gameover`);
        const label = this.next().value;
        this.jumps.push({ label, line });
        return [{ kind: "jump", label, line }];
      }
      case "stop":
        return [{ kind: "stop", line }];
      case "clear":
        this.acceptWord("screen");
        return [{ kind: "draw", shape: "cls", args: [], line }];
      case "dot": {
        this.needWord("at", `Write "dot at x, y".`);
        const args = this.xy();
        return [{ kind: "draw", shape: "pset", args, color: this.inColor(), line }];
      }
      case "line": {
        this.needWord("from", `Write "line from x1, y1 to x2, y2".`);
        const a = this.xy();
        this.needWord("to", `Write "line from x1, y1 to x2, y2".`);
        const b = this.xy();
        return [{ kind: "draw", shape: "line", args: [...a, ...b], color: this.inColor(), line }];
      }
      case "circle": {
        this.needWord("at", `Write "circle at x, y size r".`);
        const a = this.xy();
        this.needWord("size", `Write "circle at x, y size r".`);
        const r = this.expr();
        return [{ kind: "draw", shape: "circle", args: [...a, r], color: this.inColor(), line }];
      }
      case "filled":
      case "box": {
        const filled = w === "filled";
        if (filled) this.needWord("box", `Write "filled box at x, y size w by h".`);
        this.needWord("at", `Write "box at x, y size w by h".`);
        const a = this.xy();
        this.needWord("size", `Write "box at x, y size w by h".`);
        const bw = this.expr();
        this.needWord("by", `Write "box at x, y size w by h".`);
        const bh = this.expr();
        const shape: Shape = filled ? "rect" : "box";
        return [{ kind: "draw", shape, args: [...a, bw, bh], color: this.inColor(), line }];
      }
      case "write": {
        const s = this.expr();
        this.needWord("at", `Write "write "text" at x, y".`);
        const a = this.xy();
        return [{ kind: "draw", shape: "text", args: [...a, s], color: this.inColor(), line }];
      }
      case "use":
        if (!this.acceptWord("color") && !this.acceptWord("colour")) this.fail(`Write "use color red".`);
        return [{ kind: "color", value: this.expr(), line }];
      case "wait": {
        if (this.acceptWord("until") || (this.isWord("while") && this.next())) {
          const until = this.tokens[this.pos - 1].value === "until";
          const c = this.expr();
          const cond: Expr = until ? { kind: "unary", op: "not", arg: c } : c;
          return [{ kind: "while", cond, body: [{ kind: "wait", line }], line }];
        }
        if (this.atLineEnd() || this.isWord("otherwise")) return [{ kind: "wait", line }];
        const ms = this.expr();
        this.acceptWord("ms");
        return [{ kind: "wait", ms, line }];
      }
      case "sound": {
        const freq = this.expr();
        this.needWord("for", `Write "sound 440 for 200 ms".`);
        const ms = this.expr();
        this.acceptWord("ms");
        return [{ kind: "sound", freq, ms, line }];
      }
      case "beep":
        return [{ kind: "sound", freq: { kind: "lit", value: 880 }, ms: { kind: "lit", value: 80 }, line }];
      case "play": {
        const freq = this.note();
        let ms: Expr = { kind: "lit", value: 200 };
        if (this.acceptWord("for")) {
          ms = this.expr();
          this.acceptWord("ms");
        }
        return [{ kind: "sound", freq: { kind: "lit", value: freq }, ms, line }];
      }
    }
    return this.fail(`I don't know the word "${w}".`);
  }

  /** play C, play C#, play a5 → frequency in Hz. */
  private note(): number {
    const tok = this.t;
    const m = tok.type === "word" ? /^([a-g])(\d?)$/.exec(tok.value) : null;
    if (!m) this.fail(`"play" needs a note from A to G, like: play C# for 200 ms`);
    this.pos++;
    let semis = { c: -9, d: -7, e: -5, f: -4, g: -2, a: 0, b: 2 }[m[1] as "a"];
    if (this.acceptSym("#")) semis++;
    const octave = m[2] ? Number(m[2]) : 4;
    return Math.round(440 * 2 ** ((semis + (octave - 4) * 12) / 12));
  }

  private listEnd(): End | null {
    if ((this.isWord("start") || this.isWord("end")) && this.isWord("of", this.peekAt(1))) {
      const at = this.next().value as End;
      this.pos++;
      return at;
    }
    return null;
  }

  private listName(): string {
    if (this.t.type !== "word") this.fail("I expected the name of a list here.");
    return this.next().value;
  }

  private target(): Target {
    if (this.acceptWord("item")) {
      const index = this.additive();
      this.needWord("of", `Write "item 1 of xs".`);
      return { kind: "item", list: this.listName(), index };
    }
    return { kind: "name", name: this.name() };
  }

  private xy(): Expr[] {
    const x = this.expr();
    this.needSym(",", "I expected a comma between x and y.");
    return [x, this.expr()];
  }

  private inColor(): Expr | undefined {
    return this.acceptWord("in") ? this.expr() : undefined;
  }

  private exprList(): Expr[] {
    const list = [this.expr()];
    while (this.acceptSym(",")) list.push(this.expr());
    return list;
  }

  // ---- expressions --------------------------------------------------------------
  // or < and < not < comparison < + - < * / mod < unary - < ^ < primary

  private expr(): Expr {
    let left = this.and();
    while (this.acceptWord("or")) left = { kind: "binary", op: "or", left, right: this.and() };
    return left;
  }

  private and(): Expr {
    let left = this.not();
    while (this.acceptWord("and")) left = { kind: "binary", op: "and", left, right: this.not() };
    return left;
  }

  private not(): Expr {
    if (this.acceptWord("not")) return { kind: "unary", op: "not", arg: this.not() };
    return this.comparison();
  }

  private comparison(): Expr {
    let left = this.additive();
    for (;;) {
      const tok = this.t;
      if (tok.type === "sym" && ["=", "<>", "<", ">", "<=", ">="].includes(tok.value)) {
        this.pos++;
        left = { kind: "binary", op: tok.value as BinaryOp, left, right: this.additive() };
      } else if (this.acceptWord("contains")) {
        left = { kind: "binary", op: "contains", left, right: this.additive() };
      } else if (this.acceptWord("is")) {
        const negate = this.acceptWord("not");
        let op: BinaryOp = "=";
        if (this.acceptWord("less")) {
          this.needWord("than", `Write "is less than".`);
          op = "<";
        } else if (this.acceptWord("more") || this.acceptWord("greater")) {
          this.needWord("than", `Write "is more than".`);
          op = ">";
        } else if (this.isWord("at") && (this.isWord("least", this.peekAt(1)) || this.isWord("most", this.peekAt(1)))) {
          this.pos++;
          op = this.next().value === "least" ? ">=" : "<=";
        }
        if (negate && op === "=") op = "<>";
        const cmp: Expr = { kind: "binary", op, left, right: this.additive() };
        left = negate && op !== "<>" ? { kind: "unary", op: "not", arg: cmp } : cmp;
      } else return left;
    }
  }

  private additive(): Expr {
    let left = this.multiplicative();
    for (;;) {
      if (this.isSym("+") || this.isSym("-")) {
        const op = this.next().value as BinaryOp;
        left = { kind: "binary", op, left, right: this.multiplicative() };
      } else return left;
    }
  }

  private multiplicative(): Expr {
    let left = this.unary();
    for (;;) {
      if (this.isSym("*") || this.isSym("/") || this.isWord("mod")) {
        const op = this.next().value as BinaryOp;
        left = { kind: "binary", op, left, right: this.unary() };
      } else return left;
    }
  }

  private unary(): Expr {
    if (this.acceptSym("-")) {
      const arg = this.unary();
      return arg.kind === "lit" && typeof arg.value === "number" ? { kind: "lit", value: -arg.value } : { kind: "unary", op: "-", arg };
    }
    if (this.acceptSym("+")) return this.unary();
    return this.power();
  }

  private power(): Expr {
    const base = this.primary();
    if (this.acceptSym("^")) return { kind: "binary", op: "^", left: base, right: this.unary() };
    return base;
  }

  private primary(): Expr {
    const tok = this.t;
    const line = tok.line;
    if (tok.type === "num") {
      this.pos++;
      return { kind: "lit", value: Number(tok.value) };
    }
    if (tok.type === "text") {
      this.pos++;
      return { kind: "lit", value: tok.value };
    }
    if (this.acceptSym("(")) {
      const e = this.expr();
      this.needSym(")", `This "(" has no ")".`);
      return e;
    }
    if (tok.type !== "word") {
      if (tok.type === "nl" || tok.type === "eof") this.fail("This line ends too early: a value is missing.");
      this.fail(`I expected a value, not "${this.describe(tok)}".`);
    }
    const w = tok.value;
    this.pos++;
    switch (w) {
      case "yes": return { kind: "lit", value: true };
      case "no": return { kind: "lit", value: false };
      case "key": return { kind: "call", name: "key", args: [] };
      case "time": return { kind: "call", name: "time", args: [] };
      case "light":
      case "dark": {
        const table = w === "light" ? LIGHT : DARK;
        const c = this.t.value;
        if (this.t.type !== "word" || !(c in table)) this.fail(`"${w} ${c}" is not a colour I know.`);
        this.pos++;
        return { kind: "lit", value: table[c] };
      }
      case "item": {
        const index = this.additive();
        this.needWord("of", `Write "item 1 of xs".`);
        return { kind: "item", list: this.listName(), index };
      }
      case "length": {
        this.needWord("of", `Write "length of xs".`);
        return { kind: "call", name: "length", args: [this.power()] };
      }
      case "color":
      case "colour": {
        this.needWord("at", `Write "color at x, y".`);
        return { kind: "call", name: "point", args: this.xy() };
      }
      case "random": {
        if (this.acceptWord("from")) {
          const a = this.additive();
          this.needWord("to", `Write "random from 1 to 6".`);
          return { kind: "call", name: "random", args: [a, this.additive()] };
        }
        if (this.isSym("(")) break; // random(n), below
        return { kind: "call", name: "random", args: [] };
      }
    }
    if (w in COLORS) return { kind: "lit", value: COLORS[w] };
    if (this.isSym("(")) {
      this.pos++;
      const args = this.isSym(")") ? [] : this.exprList();
      this.needSym(")", `This "(" has no ")".`);
      if (w in BUILTINS) {
        const [min, max] = BUILTINS[w];
        if (args.length < min || args.length > max)
          this.fail(`"${w}" needs ${min === max ? min : `${min} to ${max}`} value${max === 1 ? "" : "s"}.`, line);
      } else this.calls.push({ name: w, args: args.length, line });
      if (w === "random" && args.length === 1)
        return { kind: "call", name: "random", args: [{ kind: "lit", value: 0 }, { kind: "binary", op: "-", left: args[0], right: { kind: "lit", value: 1 } }] };
      return { kind: "call", name: w, args };
    }
    if (RESERVED.has(w)) this.fail(`I expected a value, not the word "${w}".`, line);
    return { kind: "name", name: w };
  }
}

/** The closest instruction word (at most 2 edits away, a swap counts as 1). */
function suggest(word: string): string | null {
  let best: string | null = null;
  let bestD = 3;
  for (const w of STATEMENT_WORDS) {
    if (w === "end" || w === "otherwise") continue;
    const d = distance(word, w);
    if (d < bestD && d <= Math.max(1, Math.floor(w.length / 2))) {
      best = w;
      bestD = d;
    }
  }
  return best;
}

function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
