// Owner: Person B. Wires editor, screen, console and RUN/STOP.
// TODO(B, Step 2): real screen + fake "rings" demo on RUN; TODO(B, Step 5): swap in the real Engine.

import { setupEditor } from "./editor";

const STARTER = `10 REM BASIC SNAKE CHALLENGE
20 PRINT "READY."
`;

export function startApp(): void {
  const editor = document.querySelector<HTMLTextAreaElement>("#editor")!;
  const status = document.querySelector<HTMLSpanElement>("#status")!;
  const out = document.querySelector<HTMLPreElement>("#console")!;

  setupEditor(editor, STARTER);

  document.querySelector("#run")!.addEventListener("click", () => {
    status.textContent = "RUNNING";
    out.textContent = "Engine not connected yet.\n";
    status.textContent = "READY.";
  });
  document.querySelector("#stop")!.addEventListener("click", () => {
    status.textContent = "READY.";
  });
}
