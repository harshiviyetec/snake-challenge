// Owner: Person A. Source text → tokens, each stamped with its editor line (1 = first line).
// Words are lower-cased (the language ignores case); text in quotes is kept exactly, æ ø å included.
// `note` starts a comment to the end of the line. Every line with tokens ends with an "nl" token.

import type { CompileError } from "./types";

export type TokenType = "num" | "text" | "word" | "sym" | "nl" | "eof";

export interface Token {
  type: TokenType;
  value: string; // "num" tokens keep their digits; the parser turns them into numbers
  line: number;
}

export interface Lexed {
  tokens: Token[];
  errors: CompileError[];
}

// One alternative per token type, tried left to right: number, text, word, symbol, anything else.
// Text accepts curly quotes “ ” too, as pasted from documents and chat.
const PATTERN = /(\d*\.\d+|\d+)|["“”]([^"“”]*)(["“”]?)|([a-z]\w*)|(<>|<=|>=|[-+*/^(),=<>:#])|(\S)/gi;

const token = (type: TokenType, value: string, line: number): Token => ({ type, value, line });

/** A plain message for a character the language does not use, with hints for common slips. */
const badChar = (c: string): string =>
  c === "!" ? `Use "is not" (or <>) instead of !=.`
  : c === "_" ? "Names must start with a letter."
  : /\p{L}/u.test(c) ? `Names can only use the letters a to z ("${c}" is not one).`
  : `I don't understand the character "${c}".`;

export function lex(source: string): Lexed {
  const lines = source.split(/\r?\n/);
  const out: Lexed = { tokens: [], errors: [] };
  lines.forEach((text, i) => lexLine(text, i + 1, out));
  out.tokens.push(token("eof", "", lines.length));
  return out;
}

function lexLine(text: string, line: number, { tokens, errors }: Lexed): void {
  const start = tokens.length;
  const fail = (message: string) => errors.at(-1)?.line !== line && errors.push({ line, message }); // one per line
  for (const [, num, str, closed, word, sym, bad] of text.matchAll(PATTERN)) {
    if (num) tokens.push(token("num", num, line));
    else if (str !== undefined) {
      if (closed) tokens.push(token("text", str, line));
      else fail(`This text has no closing quote (").`);
    } else if (word) {
      const w = word.toLowerCase();
      if (w === "note") break;
      tokens.push(token("word", w, line));
    } else if (sym) tokens.push(token("sym", sym, line));
    else fail(badChar(bad));
  }
  if (tokens.length > start) tokens.push(token("nl", "", line));
}
