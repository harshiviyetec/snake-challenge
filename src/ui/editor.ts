// Owner: Person B. Code editor: a plain textarea plus a band that marks the line that failed.
// Errors count editor lines, 1 = first line (the language has no line numbers). Syntax colours are Tier 4.

export interface Editor {
  value: string;
  /** Mark editor line `line` (1 = first line), or clear the mark with null. */
  markError(line: number | null, message?: string): void;
  onChange(cb: (source: string) => void): void;
  focus(): void;
}

export interface EditorParts {
  textarea: HTMLTextAreaElement;
  mark: HTMLElement;
  markText: HTMLElement;
  caret: HTMLElement;
}

export function setupEditor(parts: EditorParts, initial: string): Editor {
  const { textarea: el, mark, markText, caret } = parts;
  const listeners: ((s: string) => void)[] = [];
  let errorLine: number | null = null;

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
    updateCaret();
    for (const cb of listeners) cb(el.value);
  }

  el.addEventListener("input", changed);
  el.addEventListener("scroll", placeMark);
  el.addEventListener("click", updateCaret);
  el.addEventListener("keyup", updateCaret);
  new ResizeObserver(placeMark).observe(el);

  // Tab inserts two spaces instead of leaving the editor (keeps undo working where it can).
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (!document.execCommand("insertText", false, "  ")) {
      el.setRangeText("  ", el.selectionStart, el.selectionEnd, "end");
      changed();
    }
  });

  updateCaret();

  return {
    get value() {
      return el.value;
    },
    set value(source: string) {
      el.value = source;
      el.scrollTop = 0;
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
