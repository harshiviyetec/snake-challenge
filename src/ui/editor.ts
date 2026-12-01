// Owner: Person B. Code editor: a plain textarea plus a band that marks the line that failed
// (CONTRACT §7). Syntax colours are Tier 4.

export interface Editor {
  value: string;
  /** Mark the BASIC line with this number (or clear the mark with null). */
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

const LINE_NUMBER = /^\s*(\d+)/;

export function setupEditor(parts: EditorParts, initial: string): Editor {
  const { textarea: el, mark, markText, caret } = parts;
  const listeners: ((s: string) => void)[] = [];
  let errorLine: number | null = null;

  el.value = initial;

  /** Which textarea row holds BASIC line `n` (-1 if none). */
  const rowOf = (n: number) =>
    el.value.split("\n").findIndex((text) => {
      const m = LINE_NUMBER.exec(text);
      return m !== null && Number(m[1]) === n;
    });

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

  /** Shows the BASIC line number the cursor is on, e.g. "LINE 30". */
  function updateCaret(): void {
    const before = el.value.slice(0, el.selectionStart);
    const row = before.split("\n").length - 1;
    const text = el.value.split("\n")[row] ?? "";
    const m = LINE_NUMBER.exec(text);
    caret.textContent = m ? `LINE ${m[1]}` : `ROW ${row + 1}`;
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
