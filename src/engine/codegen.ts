// Owner: Person A. AST → JavaScript source, run as a generator so the program can pause.
// - Every routine is a generator; calls use `yield*`, so a routine can wait or ask.
// - The main program is split at its labels into segments of a `for(;;) switch($pc)`. Inside a segment
//   loops are plain JS loops, and `jump to` sets $pc and does `continue $main`, which leaves any loop
//   with nothing to clean up (Snake jumps to gameover from inside count/forever).
// - Loop back-edges and jumps count down a budget; when it runs out the runner may end the slice.
// - Yields: -2 = slice is over, -1 = wait for the next frame, n >= 0 = wait n ms, object = ask.

import type { Expr, Program, Stmt } from "./ast";

/** What the runtime needs to run a program. */
export interface Compiled {
  code: string; // body of `new Function("$", code)`; returns { main, line, vars }
}

const BUDGET = "if(--$b<0){$b=4096;if($.slow())yield -2;}";

export function compile(program: Program): Compiled {
  const globals = new Set<string>();
  const out: string[] = [];

  // ---- expressions --------------------------------------------------------------
  const v = (name: string) => "v_" + name;

  function expr(e: Expr, locals: Set<string> | null): string {
    switch (e.kind) {
      case "lit":
        return typeof e.value === "string" ? JSON.stringify(e.value) : String(e.value);
      case "name":
        if (!locals?.has(e.name)) globals.add(e.name);
        return v(e.name);
      case "unary":
        return e.op === "-" ? `neg(${expr(e.arg, locals)})` : `!T(${expr(e.arg, locals)})`;
      case "binary": {
        const a = expr(e.left, locals);
        const b = expr(e.right, locals);
        switch (e.op) {
          case "and": return `(T(${a})&&T(${b}))`;
          case "or": return `(T(${a})||T(${b}))`;
          case "+": return `add(${a},${b})`;
          case "-": return `sub(${a},${b})`;
          case "*": return `mul(${a},${b})`;
          case "/": return `div(${a},${b})`;
          case "mod": return `mod(${a},${b})`;
          case "^": return `pow(${a},${b})`;
          case "=": return `eq(${a},${b})`;
          case "<>": return `!eq(${a},${b})`;
          case "<": return `lt(${a},${b})`;
          case ">": return `lt(${b},${a})`;
          case "<=": return `!lt(${b},${a})`;
          case ">=": return `!lt(${a},${b})`;
          case "contains": return `has(${a},${b})`;
        }
        throw new Error("unknown operator " + (e as { op: string }).op);
      }
      case "item":
        if (!locals?.has(e.list)) globals.add(e.list);
        return `item(${v(e.list)},${expr(e.index, locals)},${JSON.stringify(e.list)})`;
      case "call": {
        const args = e.args.map((a) => expr(a, locals)).join(",");
        if (program.routines.has(e.name)) return `(yield* r_${e.name}(${args}))`;
        return `$.f_${e.name}(${args})`;
      }
    }
  }

  // ---- statements -----------------------------------------------------------------
  interface Scope {
    locals: Set<string> | null; // null = main program
    labels: Map<string, number>; // label → segment number
  }

  function stmts(list: Stmt[], s: Scope): string {
    return list.map((st) => stmt(st, s)).join("\n");
  }

  function stmt(st: Stmt, s: Scope): string {
    const L = `$L=${st.line};`;
    const E = (e: Expr) => expr(e, s.locals);
    const name = (n: string) => {
      if (!s.locals?.has(n)) globals.add(n);
      return v(n);
    };
    switch (st.kind) {
      case "set":
        if (st.target.kind === "name") return `${L}${name(st.target.name)}=${E(st.value)};`;
        return `${L}setItem(${name(st.target.list)},${E(st.target.index)},${E(st.value)},${JSON.stringify(st.target.list)});`;
      case "say":
        return `${L}$.say(${E(st.value)});`;
      case "ask": {
        const answer = `$.answer(yield $.ask(${E(st.prompt)}))`;
        if (st.target.kind === "name") return `${L}${name(st.target.name)}=${answer};`;
        return `${L}setItem(${name(st.target.list)},${E(st.target.index)},${answer},${JSON.stringify(st.target.list)});`;
      }
      case "if": {
        const otherwise = st.else.length ? `else{${stmts(st.else, s)}}` : "";
        return `${L}if(T(${E(st.cond)})){${stmts(st.then, s)}}${otherwise}`;
      }
      case "count": {
        const i = name(st.name);
        const by = st.by.kind === "lit" && typeof st.by.value === "number" ? st.by.value : null;
        const from = `num(${E(st.from)})`;
        const to = `num(${E(st.to)})`;
        const body = stmts(st.body, s);
        if (by !== null) {
          const cmp = by >= 0 ? "<=" : ">=";
          return `${L}for(${i}=${from},$e${st.line}=${to};${i}${cmp}$e${st.line};${i}+=${by}){${body}\n${BUDGET}}`;
        }
        const step = `$s${st.line}`;
        return `${L}for(${i}=${from},$e${st.line}=${to},${step}=num(${E(st.by)});${step}>=0?${i}<=$e${st.line}:${i}>=$e${st.line};${i}+=${step}){${body}\n${BUDGET}}`;
      }
      case "while": {
        const isWait = st.body.length === 1 && st.body[0].kind === "wait" && st.body[0].ms === undefined;
        if (isWait) return `${L}while(T(${E(st.cond)})){$L=${st.line};yield -1;}`;
        return `${L}while(T(${E(st.cond)})){${stmts(st.body, s)}\n${BUDGET}$L=${st.line};}`;
      }
      case "leave":
        return "break;";
      case "do":
        return `${L}${E(st.call)};`;
      case "give":
        return `${L}{const $r=${E(st.value)};$L=$sl;return $r;}`;
      case "label":
        return ""; // handled when splitting the main program
      case "jump":
        return `${L}{$pc=${s.labels.get(st.label)};${BUDGET}continue $main;}`;
      case "stop":
        return `${L}throw $.STOP;`;
      case "list": {
        const l = name(st.list);
        const ln = JSON.stringify(st.list);
        if (st.op === "make") return `${L}${l}=[${st.values.map(E).join(",")}];`;
        if (st.op === "add") return `${L}list(${l},${ln}).${st.at === "end" ? "push" : "unshift"}(${E(st.value)});`;
        return `${L}$.remove(${l},${ln},${st.at === "end"});`;
      }
      case "draw": {
        const c = st.color ? `col(${E(st.color)})` : "$.c";
        if (st.shape === "cls") return `${L}$h.cls();`;
        const args = st.args.map((a, k) => (st.shape === "text" && k === 2 ? `fmt(${E(a)})` : `F(${E(a)})`));
        return `${L}$h.${st.shape}(${args.join(",")},${c});`;
      }
      case "color":
        return `${L}$.c=col(${E(st.value)});`;
      case "wait":
        return st.ms ? `${L}yield $.ms(${E(st.ms)});` : `${L}yield -1;`;
      case "sound":
        return `${L}$h.sound(num(${E(st.freq)}),num(${E(st.ms)}));`;
    }
  }

  /** Hidden loop variables ($e12, $s12) used anywhere in a body. */
  function hiddenDecls(code: string): string {
    const names = new Set(code.match(/\$[es]\d+/g) ?? []);
    return names.size ? `let ${[...names].map((n) => n + "=0").join(",")};` : "";
  }

  // ---- routines ---------------------------------------------------------------------
  const labelSeg = new Map<string, number>();
  for (const [name] of program.labels) labelSeg.set(name, labelSeg.size + 1);

  for (const r of program.routines.values()) {
    const locals = new Set<string>(r.params);
    collectCounters(r.body, locals);
    const body = stmts(r.body, { locals, labels: labelSeg });
    const extra = [...locals].filter((n) => !r.params.includes(n)).map((n) => `${v(n)}=0`);
    out.push(
      `function* r_${r.name}(${r.params.map(v).join(",")}){const $sl=$L;${extra.length ? `let ${extra.join(",")};` : ""}` +
        `${hiddenDecls(body)}\n${body}\n$L=$sl;return 0;}`,
    );
  }

  // ---- main program, split at labels ------------------------------------------------
  const segments: string[] = [""];
  for (const st of program.main) {
    if (st.kind === "label") segments.push("");
    else segments[segments.length - 1] += stmt(st, { locals: null, labels: labelSeg }) + "\n";
  }
  const cases = segments.map((code, k) => `case ${k}:\n${code}`).join("\n");
  const mainBody = `let $pc=0;\n$main: for(;;){switch($pc){\n${cases}\n}return;}`;
  out.push(`function* main(){${hiddenDecls(mainBody)}\n${mainBody}\n}`);

  globals.delete("");
  const decl = globals.size ? `let ${[...globals].map((g) => `${v(g)}=0`).join(",")};` : "";
  const vars = [...globals].filter((g) => !g.startsWith("$")).map((g) => `${JSON.stringify(g)}:${v(g)}`).join(",");
  const code = [
    `"use strict";`,
    `const {T,neg,add,sub,mul,div,mod,pow,eq,lt,has,item,setItem,list,num,F,col,fmt}=$;const $h=$.host;`,
    `let $L=0,$b=4096;`,
    decl,
    ...out,
    `return {main,line:()=>$L,vars:()=>({${vars}})};`,
  ].join("\n");
  return { code };
}

/** Count variables inside a routine are its own, so routines don't clobber the main program's loops. */
function collectCounters(list: Stmt[], into: Set<string>): void {
  for (const st of list) {
    if (st.kind === "count") {
      into.add(st.name);
      collectCounters(st.body, into);
    } else if (st.kind === "while") collectCounters(st.body, into);
    else if (st.kind === "if") {
      collectCounters(st.then, into);
      collectCounters(st.else, into);
    }
  }
}
