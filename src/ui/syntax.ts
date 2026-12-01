// Owner: Person B. Editor colours and auto-indent rules for the plain-English language.
// Only for looks: the engine (Person A) decides what is valid. Words follow the BASIC Language
// Contract (§2 reserved words, §3–§7 instructions and built-ins).

const CONTROL = new Set([
  "if", "then", "otherwise", "end", "forever", "repeat", "times", "until", "while",
  "count", "from", "to", "by", "leave", "loop", "stop", "jump", "do", "give", "back",
]);

const COMMAND = new Set([
  // instructions (§3–§6)
  "set", "say", "ask", "into", "wait", "ms", "second", "seconds", "next", "frame", "make", "list",
  "with", "put", "at", "start", "of", "add", "take", "remove", "last", "first", "item", "length",
  "clear", "screen", "write", "in", "filled", "box", "circle", "size", "line", "dot", "use",
  "color", "colour", "sound", "for", "beep", "play", "key", "time", "random",
  // built-in functions (§7)
  "round", "floor", "abs", "sqrt", "sin", "cos", "atan", "min", "max", "upper", "lower", "part",
  "number", "text", "letter", "code",
]);

const OPERATOR = new Set(["and", "or", "not", "is", "less", "more", "than", "least", "most", "contains", "mod"]);

const VALUE = new Set(["yes", "no"]);

/** Colour names → palette number (Language Contract §5), so the editor can underline them in that colour. */
export const COLOR_NAMES: Record<string, number> = {
  black: 0, blue: 1, green: 2, cyan: 3, red: 4, magenta: 5, brown: 6,
  "light grey": 7, "light gray": 7, "dark grey": 8, "dark gray": 8, "light blue": 9,
  "light green": 10, "light cyan": 11, "light red": 12, pink: 13, yellow: 14, white: 15,
};

// One alternative per kind, tried left to right. Two-word colours come before single words.
const TOKEN =
  /("[^"]*"?)|(\d*\.\d+|\d+)|\b((?:light|dark)\s+(?:grey|gray|blue|green|cyan|red))\b|([a-z_]\w*)|(\s+)|([\s\S])/gi;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const span = (cls: string, text: string) => `<span class="${cls}">${escape(text)}</span>`;

/** One line as HTML with <span class="t-…"> around each coloured piece. */
export function highlightLine(line: string): string {
  // A label on its own line: "gameover:"
  const label = /^(\s*)([a-z_]\w*)(\s*:\s*)$/i.exec(line);
  if (label) return escape(label[1]) + span("t-label", label[2]) + escape(label[3]);

  let out = "";
  let prev = ""; // previous word, lower-case
  for (const m of line.matchAll(TOKEN)) {
    const [text, str, num, pair, word, space] = m;
    if (str !== undefined) out += span("t-string", text);
    else if (num !== undefined) out += span("t-number", text);
    else if (pair !== undefined) out += span(`t-color c${COLOR_NAMES[pair.toLowerCase().replace(/\s+/g, " ")]}`, text);
    else if (word !== undefined) {
      const w = word.toLowerCase();
      if (w === "note") {
        out += span("t-comment", line.slice(m.index));
        break;
      }
      const before = line.slice(0, m.index);
      const isCall = line[m.index + text.length] === "(";
      if (/\bjump\s+to\s+$/i.test(before)) out += span("t-label", text); // jump to gameover
      else if (CONTROL.has(w)) out += span("t-control", text);
      else if (COMMAND.has(w)) out += span("t-command", text);
      else if (OPERATOR.has(w)) out += span("t-operator", text);
      else if (VALUE.has(w)) out += span("t-number", text);
      else if (w in COLOR_NAMES) out += span(`t-color c${COLOR_NAMES[w]}`, text);
      // Routine names: "to place_food", "do place_food", "on_snake(fx, fy)"
      else if (prev === "do" || /^\s*to\s+$/i.test(before) || isCall) out += span("t-name", text);
      else out += escape(text);
      prev = w;
    } else if (space !== undefined) out += text;
    else out += span("t-symbol", text);
  }
  return out;
}

/** The whole program as HTML, line by line. */
export function highlight(source: string): string {
  return source.split("\n").map(highlightLine).join("\n");
}

// ---- auto-indent ------------------------------------------------------------

export const INDENT = "  ";

/** The code part of a line, lower-case, without text in quotes or a trailing note. */
function codeOf(line: string): string {
  return line.replace(/"[^"]*"?/g, '""').replace(/\bnote\b.*$/i, "").trim().toLowerCase();
}

export const indentOf = (line: string) => /^\s*/.exec(line)![0];

/** Does this line start a block that ends with `end`? */
export function opensBlock(line: string): boolean {
  const code = codeOf(line);
  if (/^(forever|count|repeat|otherwise)\b/.test(code)) return true;
  if (/^to\s+[a-z_]/.test(code)) return true; // a routine: "to place_food"
  return /^if\b.*\bthen$/.test(code); // "if grow then" with nothing after then
}

/** Is this line `end` or `otherwise …` (which line up with the line that opened the block)? */
export function closesBlock(line: string): boolean {
  return /^(end|otherwise)\b/.test(codeOf(line));
}

/**
 * The indent that `end`/`otherwise` on row `row` should have: the indent of the line that opened
 * its block. Null if no opener is found.
 */
export function blockIndent(lines: string[], row: number): string | null {
  let depth = 0;
  for (let r = row - 1; r >= 0; r--) {
    const code = codeOf(lines[r]);
    if (code === "") continue;
    if (/^end\b/.test(code)) depth++;
    else if (/^otherwise\b/.test(code)) continue; // look past it to the `if` that opened the block
    else if (opensBlock(lines[r])) {
      if (depth === 0) return indentOf(lines[r]);
      depth--;
    }
  }
  return null;
}
