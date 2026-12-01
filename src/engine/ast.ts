// Owner: Person A. The instruction tree (AST) shared by parser and codegen — BASIC Language Contract.
// The parser turns similar instructions into one shared form, so codegen has few cases:
//   add/take        → set with + / -          beep, play C   → sound with a frequency
//   repeat n times  → count (hidden counter)  repeat until c → while (not c)
//   forever         → while yes               wait until c   → while (not c): wait for next frame
//   key, time, length of, color at, round(x)… → call          colour names   → number literals
//   random(n)       → random(0, n - 1)        otherwise if   → else: [if]
// Rules the parser enforces: every name, label and routine is lower-case; labels and `jump to`
// only appear in the main program; a routine cannot take a built-in's name.

import type { Host } from "../host/types";

/** Every node knows its kind; statements also know their editor line (1 = first line). */
type Node<K extends string, T = {}> = { kind: K } & T;
type Line<K extends string, T = {}> = Node<K, T & { line: number }>;

// ---- expressions ------------------------------------------------------------

export type BinaryOp =
  | "+" | "-" | "*" | "/" | "mod" | "^"
  | "=" | "<>" | "<" | ">" | "<=" | ">="
  | "and" | "or" | "contains";

export type Expr =
  | Node<"lit", { value: number | string | boolean }> // 5, "hi", yes, light green (→ 10)
  | Node<"name", { name: string }>
  | Node<"unary", { op: "-" | "not"; arg: Expr }>
  | Node<"binary", { op: BinaryOp; left: Expr; right: Expr }>
  | Node<"item", { list: string; index: Expr }> // item i of xs
  | Node<"call", { name: string; args: Expr[] }>; // double(5), round(x), key, time, random(a, b)…

/** Where `set` and `ask` store a value. */
export type Target = Extract<Expr, { kind: "name" | "item" }>;

// ---- statements -------------------------------------------------------------

/** Host drawing calls; args are in Host order, without the colour. */
export type Shape = Extract<keyof Host, "cls" | "pset" | "line" | "circle" | "rect" | "box" | "text">;
export type End = "start" | "end";

export type Stmt =
  | Line<"set", { target: Target; value: Expr }>
  | Line<"say", { value: Expr }>
  | Line<"ask", { prompt: Expr; target: Target }>
  | Line<"if", { cond: Expr; then: Stmt[]; else: Stmt[] }>
  | Line<"count", { name: string; from: Expr; to: Expr; by: Expr; body: Stmt[] }>
  | Line<"while", { cond: Expr; body: Stmt[] }>
  | Line<"leave">
  | Line<"do", { call: Extract<Expr, { kind: "call" }> }>
  | Line<"give", { value: Expr }>
  | Line<"label", { name: string }>
  | Line<"jump", { label: string }>
  | Line<"stop">
  | Line<"list", { op: "make"; list: string; values: Expr[] }>
  | Line<"list", { op: "add"; list: string; at: End; value: Expr }>
  | Line<"list", { op: "remove"; list: string; at: End }>
  | Line<"draw", { shape: Shape; args: Expr[]; color?: Expr }>
  | Line<"color", { value: Expr }> // use color c
  | Line<"wait", { ms?: Expr }> // no ms = wait for next frame
  | Line<"sound", { freq: Expr; ms: Expr }>;

export type Kind = Stmt["kind"];
export type StmtOf<K extends Kind> = Extract<Stmt, { kind: K }>;

// ---- program ----------------------------------------------------------------

export interface Routine {
  name: string;
  params: string[];
  body: Stmt[];
  line: number;
}

/** Maps, not plain objects, so names like "constructor" are never found by accident. */
export interface Program {
  main: Stmt[];
  routines: Map<string, Routine>;
  labels: Map<string, number>; // label name → line it is defined on
}
