// Owner: Person B. Wires editor, screen, console, keyboard, sound, RUN/STOP, the live stats pill
// and share links together. Uses the engine's createEngine(); if it's ever missing, a screen
// self-test (demo-engine.ts) runs instead, so the page still works on its own.

import type { CompileError, Engine } from "../engine";
import * as engineModule from "../engine";
import { BrowserHost } from "../host/browser";
import { Keyboard } from "../host/keyboard";
import { Screen } from "../host/screen";
import { Sound } from "../host/sound";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../host/types";
import { PAGE_CHECKS } from "./checks";
import { ConsoleView } from "./console";
import { DemoEngine } from "./demo-engine";
import { setupEditor } from "./editor";
import { programFromHash, shareUrl } from "./share";
import { formatSeconds, RunStats } from "./stats";

// v2: the plain-English language. A program saved in the old line-numbered BASIC is not reloaded.
const STORAGE_KEY = "basic-snake:source:v2";

const STARTER = `note BASIC SNAKE CHALLENGE - press Run or Ctrl+Enter
clear screen
count r from 10 to 90 by 10
  circle at 160, 100 size r in r / 10
end
write "READY." at 136, 96 in white
say "HELLO FROM BASIC"
`;

/** Every .bas file in programs/, keyed like "examples/move-dot.bas". */
const EXAMPLES: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../../programs/**/*.bas", { query: "?raw", import: "default", eager: true }),
  ).map(([path, source]) => [path.replace(/^.*\/programs\//, ""), source]),
);

type State = "ready" | "running" | "waiting" | "error";
const STATE_LABEL: Record<State, string> = {
  ready: "Ready",
  running: "Running",
  waiting: "Waiting for input",
  error: "Error",
};

/**
 * The language's error format, "Line 3: message" (line 1 = first editor line).
 * Line 0 means the error isn't about any one line, e.g. "There is no program to run yet.".
 */
export function formatError(e: CompileError): string {
  return e.line >= 1 ? `Line ${e.line}: ${e.message}` : e.message;
}

function createEngine(): { engine: Engine; real: boolean } {
  // Looked up by name so this file compiles before Person A adds the export.
  const create: unknown = Reflect.get(engineModule, "createEngine");
  if (typeof create === "function") return { engine: (create as () => Engine)(), real: true };
  return { engine: new DemoEngine(), real: false };
}

function loadSource(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? STARTER;
  } catch {
    return STARTER;
  }
}

function saveSource(source: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, source);
  } catch {
    /* private mode or storage blocked: the program just isn't remembered */
  }
}

/** Which menu entry the editor's program came from ("program:snake.bas"), or "" for none. */
const PROGRAM_KEY = "basic-snake:program:v2";

function loadProgramKey(): string {
  try {
    return localStorage.getItem(PROGRAM_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveProgramKey(key: string): void {
  try {
    localStorage.setItem(PROGRAM_KEY, key);
  } catch {
    /* not remembered */
  }
}

/** Restart a CSS animation class on an element. */
function replay(el: HTMLElement, className: string): void {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

export function startApp(): void {
  const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

  const runBtn = $<HTMLButtonElement>("#run");
  const stopBtn = $<HTMLButtonElement>("#stop");
  const status = $("#status");
  const statusText = $("#status-text");
  const canvas = $<HTMLCanvasElement>("#screen");
  const frame = $("#screen-frame");
  const screenCard = $("#screen-card");
  const focusText = $("#focus-text");
  const examples = $<HTMLSelectElement>("#examples");

  // ---- parts -------------------------------------------------------------
  const editor = setupEditor(
    {
      textarea: $("#editor"),
      colors: $("#editor-colors"),
      mark: $("#error-mark"),
      markText: $("#error-text"),
      caret: $("#caret"),
    },
    loadSource(),
  );
  const screen = new Screen(canvas);
  const keyboard = new Keyboard();
  const sound = new Sound();
  const term = new ConsoleView(
    { output: $("#console"), form: $("#input-row"), prompt: $("#input-prompt"), field: $("#input-field") },
    (waiting) => {
      if (!running) return;
      setState(waiting ? "waiting" : "running");
      if (!waiting) canvas.focus();
    },
  );
  const host = new BrowserHost(screen, keyboard, sound, term);
  keyboard.attach(canvas);

  const { engine, real } = createEngine();
  const badge = $("#engine-badge");
  badge.textContent = real ? "Engine" : "Self-test";
  badge.classList.add(real ? "live" : "demo");
  badge.title = real ? "Running your BASIC program" : "The BASIC engine isn't connected yet";

  // ---- state -------------------------------------------------------------
  let running = false;
  let failed = false;
  let state: State = "ready";

  function setState(next: State): void {
    if (next === state) return;
    state = next;
    status.dataset.state = next;
    statusText.textContent = STATE_LABEL[next];
    replay(status, "changed");
    runBtn.disabled = running;
    stopBtn.disabled = !running;
  }

  function showError(e: CompileError): void {
    failed = true;
    const msg = formatError(e);
    if (term.lastLine() !== msg) term.printStyled(msg + "\n", "err"); // the engine may print it too
    editor.markError(e.line, e.message);
  }

  engine.onError(showError);

  async function run(): Promise<void> {
    if (running) return;
    running = true;
    failed = false;
    sound.unlock();
    term.clear();
    editor.markError(null);
    host.reset();
    replay(frame, "starting");
    setState("running");
    runBtn.disabled = true;
    stopBtn.disabled = false;
    startStats();

    const errors = engine.load(editor.value);
    if (errors.length > 0) {
      errors.forEach(showError);
      editor.markError(errors[0].line, errors[0].message);
      finish();
      return;
    }

    canvas.focus();
    try {
      await engine.run(host);
    } catch (err) {
      failed = true;
      term.printStyled(`Something went wrong inside the page: ${err instanceof Error ? err.message : String(err)}\n`, "err");
      console.error(err);
    }
    finish();
  }

  function finish(): void {
    running = false;
    term.cancelInput();
    host.present();
    term.flush();
    stopStats();
    setState(failed ? "error" : "ready");
    runBtn.disabled = false;
    stopBtn.disabled = true;
  }

  // ---- live stats pill ----------------------------------------------------
  const statsPill = $("#stats");
  const statFps = $("#stat-fps"), statTime = $("#stat-time"), statFrames = $("#stat-frames");
  const stats = new RunStats();
  let statsTimer = 0;

  function showStats(): void {
    const s = stats.sample(performance.now(), host.frames);
    statFps.textContent = s.fps === null ? "–" : String(s.fps);
    statTime.textContent = formatSeconds(s.seconds);
    statFrames.textContent = s.frames.toLocaleString("en");
  }

  function startStats(): void {
    stats.start(performance.now(), host.frames);
    statsPill.classList.remove("done");
    statsPill.classList.add("live");
    showStats();
    clearInterval(statsTimer);
    statsTimer = window.setInterval(showStats, 250);
  }

  function stopStats(): void {
    clearInterval(statsTimer);
    showStats();
    statsPill.classList.replace("live", "done");
  }

  // ---- toast messages -----------------------------------------------------
  const toastEl = $("#toast");
  let toastTimer = 0;

  function toast(html: string): void {
    clearTimeout(toastTimer);
    toastEl.innerHTML = html;
    toastEl.classList.remove("leaving");
    toastEl.hidden = true;
    void toastEl.offsetWidth; // restart the slide-in
    toastEl.hidden = false;
    toastTimer = window.setTimeout(() => {
      toastEl.classList.add("leaving");
      toastTimer = window.setTimeout(() => (toastEl.hidden = true), 250);
    }, 2800);
  }

  // ---- share links --------------------------------------------------------
  $("#share").addEventListener("click", async () => {
    const url = await shareUrl(location.href, editor.value);
    history.replaceState(null, "", url); // the link is also in the address bar
    try {
      await navigator.clipboard.writeText(url);
      toast("<b>Link copied.</b> Anyone who opens it gets this program.");
    } catch {
      toast("<b>Share link ready</b> in the address bar. Copy it from there.");
    }
  });

  async function loadSharedProgram(): Promise<void> {
    const source = await programFromHash(location.hash);
    if (source === null) return;
    stop();
    editor.value = source;
    saveSource(source);
    showProgram("", "shared.bas");
    toast("<b>Shared program loaded.</b> Press Run to start it.");
  }
  window.addEventListener("hashchange", () => void loadSharedProgram());
  void loadSharedProgram();

  function stop(): void {
    if (!running) return;
    engine.stop();
    term.cancelInput();
    sound.stopAll();
  }

  // ---- controls ----------------------------------------------------------
  runBtn.addEventListener("click", () => void run());
  stopBtn.addEventListener("click", stop);
  $("#clear").addEventListener("click", () => term.clear());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void run();
    }
  });

  let saveTimer = 0;
  editor.onChange((source) => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => saveSource(source), 300);
    updateEdited();
  });

  // ---- examples menu and the program's name -------------------------------
  // Menu values are "<group>:<name>" so the two lists can't clash.
  const menu: Record<string, { name: string; source: string }> = {};
  const addGroup = (label: string, prefix: string, programs: Record<string, string>) => {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const name of Object.keys(programs).sort()) {
      menu[`${prefix}:${name}`] = { name, source: programs[name] };
      group.append(new Option(name, `${prefix}:${name}`));
    }
    examples.append(group);
  };
  addGroup("Programs", "program", EXAMPLES);
  addGroup("Page checks", "check", PAGE_CHECKS);

  const fileName = $("#file-name");
  const fileEdited = $<HTMLButtonElement>("#file-edited");
  let programKey = "";

  /** Shows which program is in the editor: in the menu and as the editor's title. */
  function showProgram(key: string, fallbackName = "program.bas"): void {
    programKey = key in menu ? key : "";
    examples.value = programKey;
    fileName.textContent = programKey ? menu[programKey].name : fallbackName;
    saveProgramKey(programKey);
    updateEdited();
  }

  /** "edited" appears once the program differs from the example it was loaded from. */
  function updateEdited(): void {
    const edited = programKey !== "" && editor.value !== menu[programKey].source;
    if (fileEdited.hidden === !edited) return;
    fileEdited.hidden = !edited;
  }

  function loadExample(key: string): void {
    const entry = menu[key];
    if (!entry) return;
    stop();
    editor.value = entry.source;
    saveSource(entry.source);
    showProgram(key);
    editor.focus();
  }

  examples.addEventListener("change", () => loadExample(examples.value));
  // Clicking "edited" puts the example back the way it was (handy after a live-edit test).
  fileEdited.addEventListener("click", () => {
    loadExample(programKey);
    toast(`<b>${fileName.textContent}</b> is back to the original.`);
  });

  showProgram(loadProgramKey());

  // ---- screen focus and sharp scaling -------------------------------------
  canvas.addEventListener("focus", () => {
    screenCard.classList.add("focused");
    focusText.textContent = "Keys go to the program";
  });
  canvas.addEventListener("blur", () => {
    screenCard.classList.remove("focused");
    focusText.textContent = "Click the screen to use the keyboard";
  });
  canvas.addEventListener("pointerdown", () => canvas.focus());

  // ---- full screen (the theme toggle is wired in main.ts, before the app starts) ----
  const fullBtn = $<HTMLButtonElement>("#fullscreen");

  /** Shows the screen card full screen; if the browser refuses, it covers the window instead. */
  async function toggleFullscreen(): Promise<void> {
    // Keys go to the program straight away, so Space or arrows never press this button again.
    canvas.focus();
    const isFull = document.fullscreenElement === screenCard || screenCard.classList.contains("maximized");
    if (isFull) {
      screenCard.classList.remove("maximized");
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    } else {
      // Real full screen if the browser allows it; otherwise (refused, or no answer within
      // half a second) cover the window instead.
      const answer = screenCard.requestFullscreen?.().then(() => true, () => false) ?? Promise.resolve(false);
      const ok = await Promise.race([answer, new Promise<boolean>((r) => setTimeout(() => r(false), 500))]);
      if (!ok || document.fullscreenElement !== screenCard) screenCard.classList.add("maximized");
    }
    updateFullscreen();
  }

  function updateFullscreen(): void {
    const isFull = document.fullscreenElement === screenCard || screenCard.classList.contains("maximized");
    screenCard.classList.toggle("is-full", isFull);
    const label = isFull ? "Leave full screen" : "Full screen";
    fullBtn.setAttribute("aria-label", label);
    fullBtn.title = label + (isFull ? " (Esc)" : "");
  }

  fullBtn.addEventListener("click", () => void toggleFullscreen());
  document.addEventListener("fullscreenchange", updateFullscreen);
  // Esc leaves the window-covering fallback (real full screen handles Esc itself).
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && screenCard.classList.contains("maximized")) {
      screenCard.classList.remove("maximized");
      updateFullscreen();
    }
  });

  /** Biggest whole-number zoom that fits, so every BASIC pixel is the same size. */
  function fitScreen(): void {
    // Room around the screen, plus space at the bottom for the stats pill.
    const w = frame.clientWidth - 24, h = frame.clientHeight - 72;
    let scale = Math.min(w / SCREEN_WIDTH, h / SCREEN_HEIGHT);
    if (scale >= 1) scale = Math.floor(scale);
    scale = Math.max(scale, 0.25);
    canvas.style.width = `${SCREEN_WIDTH * scale}px`;
    canvas.style.height = `${SCREEN_HEIGHT * scale}px`;
    // The start-up ring (CSS) is drawn the same size as the screen.
    frame.style.setProperty("--screen-w", canvas.style.width);
    frame.style.setProperty("--screen-h", canvas.style.height);
  }
  new ResizeObserver(fitScreen).observe(frame);
  fitScreen();
}
