// Owner: Person B. Page entry point.
// The theme toggle is wired first and on its own, so it works even if the rest of the page fails
// to start. Any start-up error is written into the Console panel, not just the browser's devtools.
import "./ui/style.css";
import { startApp } from "./ui/app";
import { setupThemeToggle } from "./ui/theme";

/** Shows a page error in the Console panel under the screen. */
function reportPageError(what: string, err: unknown): void {
  console.error(what, err);
  const out = document.querySelector("#console");
  if (!out) return;
  const line = document.createElement("span");
  line.className = "err";
  line.textContent = `${what}: ${err instanceof Error ? err.message : String(err)}\n`;
  out.append(line);
}

try {
  const themeButton = document.querySelector<HTMLButtonElement>("#theme");
  if (themeButton) setupThemeToggle(themeButton);
} catch (err) {
  reportPageError("The light/dark toggle could not start", err);
}

try {
  startApp();
} catch (err) {
  reportPageError("The page could not start", err);
}

window.addEventListener("error", (e) => reportPageError("Page error", e.error ?? e.message));
window.addEventListener("unhandledrejection", (e) => reportPageError("Page error", e.reason));
