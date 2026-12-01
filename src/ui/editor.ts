// Owner: Person B. Code editor: a plain textarea with coloured text behind it, auto-indent, and a
// band that marks the line that failed. Errors count editor lines, 1 = first line.
//
// How the colours work: the textarea's own text is transparent (only its caret and selection
// show), and a <pre> with the same font, padding and scroll position sits underneath showing the
// same text in colour. Typing, undo, copy and paste are all the browser's own textarea.

import { blockIndent, closesBlock, highlight, INDENT, indentOf, opensBlock } from "./syntax";

export interface Editor {
  value: string;
  /** Mark editor line `line` (1 = first line), or clear the mark with null. */
  markError(line: number | null, message?: string): void;
  onChange(cb: (source: string) => void): void;
  focus(): void;
}

export interface EditorParts {
  textarea: HTMLTextAreaElement;
  /** The <pre> under the textarea that shows the coloured text. */
  colors: HTMLElement;
  mark: HTMLElement;
  markText: HTMLElement;
  caret: HTMLElement;
}

export function setupEditor(parts: EditorParts, initial: string): Editor {
  const { textarea: el, colors, mark, markText, caret } = parts;
  const listeners: ((s: string) => void)[] = [];
  let errorLine: number | null = null;
  let editing = false; // true while we change the text ourselves (auto-indent)

  el.value = initial;

  /** Textarea row (0-based) for editor line `n` (1 = first line), or -1 if there's no such line. */
  const rowOf = (n: number) => {
    const rows = el.value.split("\n").length;
    return Number.isInteger(n) && n >= 1 && n <= rows ? n - 1 : -1;
  };

  const metrics = () => {
    const cs = getComputedStyle(el);
    return { lineHeight: parseFloat(cs.lineHeight) || 22, padTop: parseFloat(cs.paddingTop) || 0 };
  };

  // ---- colours --------------------------------------------------------------

  function paint(): void {
    // The extra newline keeps the last line's height when the text ends with "\n".
    colors.innerHTML = highlight(el.value) + "\n";
    syncScroll();
  }

  function syncScroll(): void {
    colors.scrollTop = el.scrollTop;
    colors.scrollLeft = el.scrollLeft;
  }

  // ---- error band -----------------------------------------------------------

  function placeMark(): void {
    const row = errorLine === null ? -1 : rowOf(errorLine);
    if (row < 0) {
      mark.hidden = true;
      return;
    }
    const { lineHeight, padTop } = metrics();
    mark.style.top = `${padTop + row * lineHeight - el.scrollTop}px`;
    mark.hidden = false;
  }

  function scrollToRow(row: number): void {
    const { lineHeight, padTop } = metrics();
    const top = padTop + row * lineHeight;
    if (top < el.scrollTop || top + lineHeight > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(0, top - el.clientHeight / 3);
    }
  }

  /** Shows the line the cursor is on, counted like error messages count them ("Line 3"). */
  function updateCaret(): void {
    const line = el.value.slice(0, el.selectionStart).split("\n").length;
    caret.textContent = `Line ${line}`;
  }

  function changed(): void {
    if (errorLine !== null) {
      errorLine = null;
      placeMark();
    }
    paint();
    updateCaret();
    for (const cb of listeners) cb(el.value);
  }

  // ---- editing helpers ------------------------------------------------------

  /** Replace part of the text the way typing would, so Ctrl+Z still undoes it. */
  function replace(start: number, end: number, text: string): void {
    editing = true;
    el.setSelectionRange(start, end);
    const ok = document.execCommand("insertText", false, text);
    editing = false;
    if (!ok) el.setRangeText(text, start, end, "end");
    changed();
  }

  /** Start and end of the line the cursor is on. */
  function currentLine(): { start: number; end: number; text: string; row: number } {
    const v = el.value, pos = el.selectionStart;
    const start = v.lastIndexOf("\n", pos - 1) + 1;
    let end = v.indexOf("\n", pos);
    if (end < 0) end = v.length;
    return { start, end, text: v.slice(start, end), row: v.slice(0, start).split("\n").length - 1 };
  }

  /** `end` / `otherwise` typed on its own line: move it back to line up with its block. */
  function outdentCloser(): void {
    const line = currentLine();
    if (el.selectionStart !== line.end || el.selectionEnd !== line.end) return;
    if (!/^\s*(end|otherwise)$/i.test(line.text)) return;
    const target = blockIndent(el.value.split("\n"), line.row);
    if (target === null || target === indentOf(line.text)) return;
    replace(line.start, line.end, target + line.text.trimStart());
  }

  /** Enter: keep the indent, one step deeper after a line that opens a block. */
  function newLine(): void {
    const v = el.value;
    const start = v.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let before = v.slice(start, el.selectionStart);
    if (closesBlock(before)) {
      const target = blockIndent(v.split("\n"), v.slice(0, start).split("\n").length - 1);
      if (target !== null) before = target + before.trimStart();
    }
    const indent = indentOf(before) + (opensBlock(before) ? INDENT : "");
    replace(start, el.selectionEnd, before + "\n" + indent);
  }

  /** Shift+Tab: take one indent step off the start of the line. */
  function outdentLine(): void {
    const line = currentLine();
    const remove = Math.min(INDENT.length, indentOf(line.text).length);
    if (remove === 0) return;
    const caretAt = Math.max(line.start, el.selectionStart - remove);
    replace(line.start, line.start + remove, "");
    el.setSelectionRange(caretAt, caretAt);
  }

  // ---- events ---------------------------------------------------------------

  el.addEventListener("input", () => {
    if (editing) return;
    changed();
    outdentCloser();
  });
  el.addEventListener("scroll", () => {
    syncScroll();
    placeMark();
  });
  el.addEventListener("click", updateCaret);
  el.addEventListener("keyup", updateCaret);
  new ResizeObserver(placeMark).observe(el);

  el.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      newLine();
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) outdentLine();
      else replace(el.selectionStart, el.selectionEnd, INDENT);
    }
  });

  paint();
  updateCaret();

  return {
    get value() {
      return el.value;
    },
    set value(source: string) {
      el.value = source;
      el.scrollTop = 0;
      el.scrollLeft = 0;
      el.setSelectionRange(0, 0);
      changed();
    },
    markError(line, message = "") {
      errorLine = line;
      markText.textContent = message;
      markText.hidden = !message;
      // Restart the slide-in animation even if the band was already showing.
      mark.hidden = true;
      void mark.offsetWidth;
      if (line !== null) {
        const row = rowOf(line);
        if (row >= 0) scrollToRow(row);
      }
      placeMark();
    },
    onChange(cb) {
      listeners.push(cb);
    },
    focus() {
      el.focus();
    },
  };
}
