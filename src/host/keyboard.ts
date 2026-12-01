// Owner: Person B. Key queue behind INKEY$ — CONTRACT.md §4.

export const KEY_QUEUE_SIZE = 8;

const NAMED: Record<string, string> = {
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
  Enter: "ENTER",
  Escape: "ESC",
};

type KeyInfo = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">;

/**
 * What INKEY$ returns for a key press, or null if the program should not see it
 * (Tab, Shift on its own, F-keys, browser shortcuts like Ctrl+R).
 */
export function keyName(e: KeyInfo): string | null {
  // Ctrl/Cmd shortcuts belong to the browser. AltGr shows up as Ctrl+Alt on Windows
  // (that's how Nordic keyboards type @ £ $ { }), so let those through.
  if (e.metaKey || (e.ctrlKey && !e.altKey)) return null;
  const named = NAMED[e.key];
  if (named) return named;
  if ([...e.key].length === 1) return e.key.toUpperCase();
  return null;
}

export class Keyboard {
  private queue: string[] = [];

  /** Add a key. When 8 keys are already waiting, extras are dropped. */
  push(name: string): void {
    if (this.queue.length < KEY_QUEUE_SIZE) this.queue.push(name);
  }

  /** The next key, or "" if none is waiting. */
  inkey(): string {
    return this.queue.shift() ?? "";
  }

  clear(): void {
    this.queue = [];
  }

  /** Capture keys while `el` has focus. Returns a function that stops capturing. */
  attach(el: HTMLElement): () => void {
    const onKeyDown = (e: KeyboardEvent) => {
      const name = keyName(e);
      if (name === null) return;
      e.preventDefault(); // arrows and space must not scroll the page
      this.push(name);
    };
    el.addEventListener("keydown", onKeyDown);
    return () => el.removeEventListener("keydown", onKeyDown);
  }
}
