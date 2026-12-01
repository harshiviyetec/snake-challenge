// Owner: Person B. The console panel under the screen: PRINT output and INPUT (CONTRACT §6).
// PRINT text is collected and written once per animation frame, so a PRINT in a tight loop
// doesn't slow the program down with a page update per call.

import type { ConsoleSink } from "../host/browser";

/** Keep at most this much text; older output is dropped. */
const MAX_CHARS = 200_000;

export interface ConsoleParts {
  output: HTMLElement;
  form: HTMLFormElement;
  prompt: HTMLElement;
  field: HTMLInputElement;
}

export class ConsoleView implements ConsoleSink {
  private pending = "";
  private scheduled = false;
  private length = 0;
  private promptText = "";
  private resolveInput: ((answer: string) => void) | null = null;

  constructor(
    private readonly parts: ConsoleParts,
    /** Called with true when INPUT starts waiting, false when it's answered or cancelled. */
    private readonly onWaiting: (waiting: boolean) => void = () => {},
  ) {
    parts.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const resolve = this.resolveInput;
      if (!resolve) return;
      const answer = parts.field.value;
      this.endInput();
      this.print(this.promptText + answer + "\n");
      resolve(answer);
    });
  }

  print(s: string): void {
    if (!s) return;
    this.pending += s;
    if (!this.scheduled) {
      this.scheduled = true;
      requestAnimationFrame(() => this.flush());
    }
  }

  /** Text in a styled span, e.g. "err" for errors or "note" for messages from the page. */
  printStyled(s: string, className: string): void {
    this.flush();
    const span = document.createElement("span");
    span.className = className;
    span.textContent = s;
    this.parts.output.append(span);
    this.length += s.length;
    this.scrollToEnd();
  }

  flush(): void {
    this.scheduled = false;
    if (!this.pending) return;
    this.parts.output.append(this.pending);
    this.length += this.pending.length;
    this.pending = "";
    if (this.length > MAX_CHARS) {
      const keep = (this.parts.output.textContent ?? "").slice(-MAX_CHARS / 2);
      this.parts.output.textContent = keep;
      this.length = keep.length;
    }
    this.scrollToEnd();
  }

  /** The last line of output (without its newline). */
  lastLine(): string {
    this.flush();
    const lines = (this.parts.output.textContent ?? "").replace(/\n$/, "").split("\n");
    return lines[lines.length - 1];
  }

  clear(): void {
    this.pending = "";
    this.length = 0;
    this.parts.output.textContent = "";
  }

  input(prompt: string): Promise<string> {
    this.flush();
    this.cancelInput();
    const { form, prompt: label, field } = this.parts;
    this.promptText = prompt;
    label.textContent = prompt;
    field.value = "";
    form.hidden = false;
    field.focus();
    this.onWaiting(true);
    return new Promise((resolve) => {
      this.resolveInput = resolve;
    });
  }

  /** STOP while INPUT is waiting: answer with "" so the engine can notice the stop. */
  cancelInput(): void {
    const resolve = this.resolveInput;
    if (!resolve) return;
    this.endInput();
    resolve("");
  }

  private endInput(): void {
    this.resolveInput = null;
    this.parts.form.hidden = true;
    this.onWaiting(false);
  }

  private scrollToEnd(): void {
    const out = this.parts.output;
    out.scrollTop = out.scrollHeight;
  }
}
