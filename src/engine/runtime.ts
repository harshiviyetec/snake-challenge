// Owner: Person A. Runs compiled code in slices per animation frame; WAIT ends a slice.
// Agreed with Person B and Person C (BASIC Language Contract §6, §8):
// - Errors only go out through onError, once; the engine never prints them (the page does).
// - After `await host.input()` returns, check the stop flag first: Stop during `ask` makes the page
//   answer "", and the program must end quietly without storing it.
// - Keys from host.inkey() are lower-cased, and " " becomes "space".

import type { Host } from "../host/types";
import type { Compiled } from "./codegen";
import type { CompileError } from "./types";

/** How the engine steers a running program: the Stop button sets `stopped`. */
export interface Control {
  stopped: boolean;
  onError(e: CompileError): void;
  /** Filled in by execute: the program's variables, for a variable watch. */
  vars?: () => Record<string, unknown>;
}

/** A mistake found while running, shown as "Line n: message". */
export class RunError extends Error {}

const STOP = { stop: true };
const SLICE_MS = 12; // run this long, then show the screen and let the page breathe

type Value = number | string | boolean | Value[];
interface Ask { prompt: string }
interface Loaded {
  main: () => Generator<number | Ask, void, unknown>;
  line: () => number;
  vars: () => Record<string, unknown>;
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** Numbers print without float noise: 0.1 + 0.2 → 0.3, 0.0651000000089 → 0.0651. */
export function fmt(v: unknown): string {
  if (typeof v === "number") {
    if (Number.isInteger(v)) return String(v);
    const r = Math.abs(v) >= 1e-3 ? parseFloat(v.toFixed(9)) : v; // at most 9 decimals
    return String(parseFloat(r.toPrecision(10))); // at most 10 significant digits
  }
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (Array.isArray(v)) return v.map(fmt).join(", ");
  return String(v);
}

/** A value inside an error message: text in quotes. */
const show = (v: unknown): string => (typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? "a list" : fmt(v));

function mathError(op: string, a: unknown, b: unknown): never {
  if (typeof a === "string" || typeof b === "string") throw new RunError(`Can't do maths with text: ${show(a)} ${op} ${show(b)}.`);
  if (Array.isArray(a) || Array.isArray(b)) throw new RunError(`Can't do maths with a list: ${show(a)} ${op} ${show(b)}.`);
  throw new RunError(`Can't do maths with yes/no: ${show(a)} ${op} ${show(b)}.`);
}

function num(v: unknown): number {
  if (typeof v === "number") return v;
  throw new RunError(`I need a number here, not ${show(v)}.`);
}

function list(v: unknown, name: string): Value[] {
  if (Array.isArray(v)) return v;
  throw new RunError(`${name} is not a list. Make it first, like: make list ${name}`);
}

function index(xs: Value[], i: unknown, name: string): number {
  const n = num(i);
  if (!Number.isInteger(n) || n < 1 || n > xs.length)
    throw new RunError(`There is no item ${fmt(n)}. The list ${name} has ${xs.length} item${xs.length === 1 ? "" : "s"}.`);
  return n - 1;
}

const lower = (v: unknown) => (typeof v === "string" ? v.toLowerCase() : v);
const eq = (a: unknown, b: unknown): boolean =>
  a === b || (typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase());

function makeRuntime(host: Host) {
  const start = now();
  let sliceStart = now();
  const $ = {
    host,
    STOP,
    c: 15,
    startSlice() {
      sliceStart = now();
    },
    slow: () => now() - sliceStart > SLICE_MS,

    T: (v: unknown): boolean => v === true || (v !== false && v !== 0 && v !== "" && v !== undefined),
    neg: (a: unknown) => (typeof a === "number" ? -a : mathError("-", 0, a)),
    add(a: unknown, b: unknown) {
      if (typeof a === "number" && typeof b === "number") return a + b;
      if (typeof a === "string" || typeof b === "string") return fmt(a) + fmt(b);
      return mathError("+", a, b);
    },
    sub: (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? a - b : mathError("-", a, b)),
    mul: (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? a * b : mathError("*", a, b)),
    div(a: unknown, b: unknown) {
      if (typeof a !== "number" || typeof b !== "number") return mathError("/", a, b);
      if (b === 0) throw new RunError("Can't divide by zero.");
      return a / b;
    },
    mod(a: unknown, b: unknown) {
      if (typeof a !== "number" || typeof b !== "number") return mathError("mod", a, b);
      if (b === 0) throw new RunError("Can't divide by zero.");
      return a - b * Math.floor(a / b);
    },
    pow: (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? a ** b : mathError("^", a, b)),
    eq,
    lt(a: unknown, b: unknown): boolean {
      if (typeof a === "number" && typeof b === "number") return a < b;
      if (typeof a === "string" && typeof b === "string") return a.toLowerCase() < b.toLowerCase();
      throw new RunError(`Can't compare ${show(a)} with ${show(b)}.`);
    },
    has(a: unknown, b: unknown): boolean {
      if (Array.isArray(a)) return a.some((x) => eq(x, b));
      if (typeof a === "string") return a.toLowerCase().includes(fmt(b).toLowerCase());
      throw new RunError(`"contains" needs a list or text, not ${show(a)}.`);
    },
    item: (xs: unknown, i: unknown, name: string) => {
      const l = list(xs, name);
      return l[index(l, i, name)];
    },
    setItem(xs: unknown, i: unknown, v: Value, name: string) {
      const l = list(xs, name);
      l[index(l, i, name)] = v;
    },
    list,
    remove(xs: unknown, name: string, last: boolean) {
      const l = list(xs, name);
      if (l.length === 0) throw new RunError(`The list ${name} is empty, there is nothing to remove.`);
      if (last) l.pop();
      else l.shift();
    },
    num,
    F: (v: unknown) => Math.floor(num(v)),
    col: (v: unknown) => ((Math.floor(num(v)) % 16) + 16) % 16,
    fmt,

    say: (v: unknown) => host.print(fmt(v) + "\n"),
    ask: (prompt: unknown): Ask => ({ prompt: fmt(prompt) }),
    answer(a: unknown): Value {
      const s = String(a ?? "");
      return /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(s) ? Number(s) : s;
    },
    ms: (v: unknown) => Math.max(0, num(v)),

    // built-ins
    f_key() {
      const k = host.inkey();
      return k === " " ? "space" : k.toLowerCase();
    },
    f_time: () => (now() - start) / 1000,
    f_random(a?: unknown, b?: unknown) {
      if (a === undefined) return Math.random();
      const lo = Math.ceil(num(a));
      const hi = Math.floor(num(b));
      return lo + Math.floor(Math.random() * (hi - lo + 1));
    },
    f_length(v: unknown) {
      if (Array.isArray(v) || typeof v === "string") return v.length;
      throw new RunError(`"length of" needs a list or text, not ${show(v)}.`);
    },
    f_point: (x: unknown, y: unknown) => host.point(Math.floor(num(x)), Math.floor(num(y))),
    f_upper: (s: unknown) => fmt(s).toUpperCase(),
    f_lower: (s: unknown) => fmt(s).toLowerCase(),
    f_part: (s: unknown, start: unknown, n?: unknown) => {
      const from = Math.max(0, Math.floor(num(start)) - 1);
      return n === undefined ? fmt(s).slice(from) : fmt(s).substr(from, Math.max(0, Math.floor(num(n))));
    },
    f_first: (s: unknown, n: unknown) => fmt(s).slice(0, Math.max(0, Math.floor(num(n)))),
    f_last: (s: unknown, n: unknown) => {
      const k = Math.max(0, Math.floor(num(n)));
      return k === 0 ? "" : fmt(s).slice(-k);
    },
    f_round: (x: unknown) => Math.round(num(x)),
    f_int: (x: unknown) => Math.floor(num(x)),
    f_floor: (x: unknown) => Math.floor(num(x)),
    f_ceil: (x: unknown) => Math.ceil(num(x)),
    f_abs: (x: unknown) => Math.abs(num(x)),
    f_sqrt(x: unknown) {
      const n = num(x);
      if (n < 0) throw new RunError(`Can't take the square root of ${fmt(n)}.`);
      return Math.sqrt(n);
    },
    f_sin: (x: unknown) => Math.sin(num(x)),
    f_cos: (x: unknown) => Math.cos(num(x)),
    f_tan: (x: unknown) => Math.tan(num(x)),
    f_atan: (x: unknown) => Math.atan(num(x)),
    f_min: (a: unknown, b: unknown) => Math.min(num(a), num(b)),
    f_max: (a: unknown, b: unknown) => Math.max(num(a), num(b)),
    f_text: (v: unknown) => fmt(v),
    f_number(v: unknown) {
      const n = Number(fmt(v).trim());
      if (fmt(v).trim() === "" || Number.isNaN(n)) throw new RunError(`${show(v)} is not a number.`);
      return n;
    },
  };
  return $;
}

const nextFrame = () =>
  new Promise<void>((resolve) =>
    typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => resolve()) : setTimeout(resolve, 0),
  );

/** Sleeps in short steps so the Stop button works during a long wait. */
async function sleep(ms: number, control: Control): Promise<void> {
  const end = now() + ms;
  for (;;) {
    const left = end - now();
    if (left <= 0 || control.stopped) return;
    await new Promise((r) => setTimeout(r, Math.min(left, 50)));
  }
}

/** Turns compiled code into a runnable program (throws only on an engine bug). */
export function instantiate(compiled: Compiled, host: Host) {
  const $ = makeRuntime(host);
  const loaded = new Function("$", compiled.code)($) as Loaded;
  return { $, loaded };
}

export async function execute(compiled: Compiled, host: Host, control: Control): Promise<void> {
  const { $, loaded } = instantiate(compiled, host);
  control.vars = loaded.vars;
  const gen = loaded.main();
  let send: unknown = undefined;
  try {
    for (;;) {
      $.startSlice();
      const r = gen.next(send);
      send = undefined;
      if (r.done) break;
      const v = r.value;
      host.present();
      if (typeof v === "number") {
        if (v >= 0) await sleep(v, control);
        else await nextFrame();
      } else {
        const answer = await host.input(v.prompt);
        if (control.stopped) return;
        send = answer;
      }
      if (control.stopped) return;
    }
  } catch (e) {
    if (e === STOP) return;
    if (control.stopped) return;
    const message =
      e instanceof RunError ? e.message
      : e instanceof RangeError ? "Too many routines inside each other (does a routine keep calling itself?)."
      : `Something went wrong inside the engine: ${e instanceof Error ? e.message : String(e)}`;
    control.onError({ line: loaded.line(), message });
  } finally {
    host.present();
  }
}
