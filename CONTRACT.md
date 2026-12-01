# CONTRACT.md — BASIC Snake Challenge

The agreement between the three parts of our project. **If it is in here, everyone builds to it.
If you want to change it, say it out loud, get a yes from the team, then edit this file.**

Version: 1.0 · Frozen at T+0:15

---

## 1. Who owns what

| Role | Person | Owns (only this person edits) |
|---|---|---|
| 🧠 Brain | Person A | `src/engine/` — lexer, parser, codegen, runtime |
| 🎨 Body | Person B | `src/host/` — screen, font, keyboard, sound · `src/ui/` · `index.html` |
| 🐍 Player | Person C | `programs/` — Snake, demo, examples · `tests/` · `BENCHMARKS.md` |
| Shared | Everyone | `CONTRACT.md` (by agreement only) |

```
/
├─ index.html
├─ CONTRACT.md
├─ BENCHMARKS.md
├─ src/
│  ├─ engine/   (A)  types.ts  lexer.ts  parser.ts  codegen.ts  runtime.ts  index.ts
│  ├─ host/     (B)  types.ts  screen.ts  font.ts  keyboard.ts  sound.ts  headless.ts
│  └─ ui/       (B)  app.ts  editor.ts  style.css
├─ programs/    (C)  snake.bas  demo.bas  examples/*.bas
└─ tests/       (C)  *.bas + *.expected.txt
```

Merge to the shared branch **at least every 30 minutes**. Never edit another person's folder —
ask them instead.

---

## 2. The screen

- Size: **320 × 200** pixels. Shown scaled up, sharp (no blur).
- Origin **(0, 0) is the top-left**. X grows right, Y grows down.
- Coordinates are rounded down to whole numbers. Anything off-screen is **silently ignored** (no error).
- **Snake tip:** use 8×8 cells → a grid of **40 × 25**.

### Palette (16 colours)

| # | Colour | Hex | # | Colour | Hex |
|---|---|---|---|---|---|
| 0 | Black | `#000000` | 8 | Dark grey | `#555555` |
| 1 | Blue | `#0000AA` | 9 | Light blue | `#5555FF` |
| 2 | Green | `#00AA00` | 10 | Light green | `#55FF55` |
| 3 | Cyan | `#00AAAA` | 11 | Light cyan | `#55FFFF` |
| 4 | Red | `#AA0000` | 12 | Light red | `#FF5555` |
| 5 | Magenta | `#AA00AA` | 13 | Light magenta | `#FF55FF` |
| 6 | Brown | `#AA5500` | 14 | Yellow | `#FFFF55` |
| 7 | Light grey | `#AAAAAA` | 15 | White | `#FFFFFF` |

Colour numbers outside 0–15 wrap around (`c MOD 16`). The current colour starts as **15 (white)**.

---

## 3. The BASIC language

### 3.1 Program shape
- Every line starts with a **line number** (1–65535). Lines run in number order.
- Several statements on one line are separated by **`:`**.
- Keywords and variable names are **case-insensitive** (`print` = `PRINT`).
- Comments: `REM anything` or `' anything` — to the end of the line.

### 3.2 Values and variables
- **Numbers:** decimals allowed (`3.5`). All maths is floating point.
- **Strings:** in double quotes: `"HELLO"`. Joined with `+`.
- **Variable names:** a letter, then letters/digits (`X`, `SCORE`, `X2`).
  Names ending in **`$`** hold strings (`K$`, `NAME$`). `X` and `X$` are different variables.
- Unset variables start at **0** or **""**.
- **True is -1, false is 0.** Any non-zero number counts as true in `IF`.

### 3.3 Arrays
- `DIM A(100)` makes `A(0)` … `A(100)` (101 slots). `DIM G(39, 24)` for 2-D.
- Using an array without `DIM` auto-creates it with slots 0–10.
- Index out of range → `?BAD SUBSCRIPT ERROR`.

### 3.4 Operators (highest priority first)

| Priority | Operators |
|---|---|
| 1 | `( )` |
| 2 | `^` (power) |
| 3 | `-` (negative) |
| 4 | `*` `/` `MOD` |
| 5 | `+` `-` |
| 6 | `=` `<>` `<` `>` `<=` `>=` (work on numbers and strings) |
| 7 | `NOT` |
| 8 | `AND` |
| 9 | `OR` |

`=` means "compare" inside expressions and "assign" at the start of a statement.

### 3.5 Statements

**Core**

| Statement | Meaning |
|---|---|
| `LET X = 5` or `X = 5` | Assign (`LET` is optional) |
| `PRINT a; b, c` | Print to the console. `;` = no gap, `,` = tab, ending with `;` = no new line |
| `INPUT "Prompt"; X` | Ask the user for a value |
| `IF cond THEN stmts [ELSE stmts]` | All on one line. `THEN 100` means `THEN GOTO 100` |
| `FOR I = a TO b [STEP s]` … `NEXT [I]` | Loop. Default step 1. Negative step counts down |
| `GOTO 100` | Jump to line 100 |
| `GOSUB 500` … `RETURN` | Call a subroutine and come back |
| `END` | Stop the program normally |
| `STOP` | Stop and report `BREAK IN <line>` |
| `DIM A(n)` | Create an array |
| `DATA 1, 2, "X"` · `READ A, B, C$` · `RESTORE` | Built-in data lists *(Tier 4)* |
| `DEF FN F(X) = X * 2` | One-line function, used as `FN F(3)` *(Tier 4)* |

**Graphics** — the colour `c` is always optional; if left out, the current `COLOR` is used.

| Statement | Meaning |
|---|---|
| `CLS` | Fill the whole screen with colour 0 (black) |
| `COLOR c` | Set the current drawing colour |
| `PSET x, y [, c]` | Draw one pixel |
| `LINE x1, y1, x2, y2 [, c]` | Draw a straight line |
| `CIRCLE x, y, r [, c]` | Draw a circle outline |
| `RECT x, y, w, h [, c]` | Draw a **filled** rectangle (top-left corner, width, height) |
| `BOX x, y, w, h [, c]` | Draw a rectangle **outline** |
| `TEXT x, y, "string" [, c]` | Draw text with the 8×8 font, top-left at x, y |

**Game**

| Statement | Meaning |
|---|---|
| `WAIT ms` | Pause for `ms` milliseconds. **The screen updates here.** |
| `SOUND freq, ms` | Beep at `freq` Hz for `ms` milliseconds. Does not pause the program |

### 3.6 Functions

| Function | Returns |
|---|---|
| `INKEY$` | The next key pressed, or `""` if none (see §4) |
| `TIMER` | Seconds since RUN, with decimals (e.g. `3.217`) |
| `RND` | Random decimal from 0 up to (not including) 1 |
| `RND(n)` | Random whole number from **0 to n-1** (`RND(40)` → 0–39) |
| `POINT(x, y)` | Colour number at that pixel (0 if off-screen) — handy for snake collisions |
| `INT(x)` `ABS(x)` `SQR(x)` `SIN(x)` `COS(x)` `ATN(x)` `SGN(x)` | Usual maths. Angles in radians |
| `LEN(s$)` `LEFT$(s$, n)` `RIGHT$(s$, n)` `MID$(s$, start [, n])` | String tools. `MID$` starts counting at 1 |
| `STR$(x)` `VAL(s$)` `CHR$(n)` `ASC(s$)` | Convert between numbers and text |

---

## 4. Keyboard

- Each key press joins a queue (max **8** keys; extras are dropped). `INKEY$` takes **one** key per call.
- Keys are only captured while the screen has focus (click the screen first). Arrow keys must not scroll the page.

| Key pressed | `INKEY$` returns |
|---|---|
| Letters | Upper-case letter: `"A"` … `"Z"` (also for lower-case) |
| Digits / symbols | The character itself: `"5"`, `"+"` |
| Space | `" "` |
| Arrow keys | `"UP"` `"DOWN"` `"LEFT"` `"RIGHT"` |
| Enter / Escape | `"ENTER"` / `"ESC"` |
| Nothing waiting | `""` |

---

## 5. Timing and the screen update

- Drawing goes into a hidden picture first. **The visible screen updates only when the program
  pauses**: at `WAIT`, at `END`, or when the runner gives the browser a break (§6).
- This means **no flicker**: `CLS` then redraw then `WAIT` always looks smooth.
- A game loop should have one `WAIT` per frame. `WAIT 16` ≈ 60 frames per second.
- `STOP` button in the UI stops the program at any time.

---

## 6. Text output

- `PRINT` writes to a **text console panel under the screen**, not onto the graphics.
  (Use `TEXT` to write on the screen.)
- The font is our own **8×8 bitmap font**: ASCII 32–126 **plus `æ ø å Æ Ø Å`**.
  Any other character draws as `?`.
- `INPUT` shows the prompt in the console and waits for the user to type and press Enter.

---

## 7. Errors

Shown in the console in this exact format, then the program stops:

```
?<KIND> ERROR IN <line>
```

| Kind | When |
|---|---|
| `SYNTAX` | Code can't be understood (reported **before** running, for all bad lines) |
| `UNDEFINED LINE` | `GOTO`/`GOSUB` to a line that doesn't exist |
| `RETURN WITHOUT GOSUB` | `RETURN` with nothing to return to |
| `NEXT WITHOUT FOR` | `NEXT` with no matching `FOR` |
| `TYPE MISMATCH` | Mixing text and numbers (`X = "A"`) |
| `DIVISION BY ZERO` | Dividing by 0 |
| `BAD SUBSCRIPT` | Array index out of range |
| `OUT OF DATA` | `READ` past the end of `DATA` |

The editor should also highlight the line that failed.

---

## 8. Plug between Brain (A) and Body (B)

### 8.1 What the Brain calls on the Body — `Host`

Person B builds this. Person A only ever talks to the screen/keys/sound through it.
Values arrive already rounded and colour-wrapped; the Host just draws.

```ts
export interface Host {
  // graphics (c = palette index 0–15)
  cls(): void;
  pset(x: number, y: number, c: number): void;
  line(x1: number, y1: number, x2: number, y2: number, c: number): void;
  circle(x: number, y: number, r: number, c: number): void;
  rect(x: number, y: number, w: number, h: number, c: number): void;  // filled
  box(x: number, y: number, w: number, h: number, c: number): void;   // outline
  text(x: number, y: number, s: string, c: number): void;
  point(x: number, y: number): number;
  present(): void;          // copy hidden picture to the visible screen

  // input / output
  inkey(): string;          // "" if nothing waiting
  print(s: string): void;   // append to console (caller adds "\n" when needed)
  input(prompt: string): Promise<string>;
  sound(freq: number, ms: number): void;
}
```

Person B also provides **`HeadlessHost`** (in `src/host/headless.ts`): same interface, no browser
needed — keeps the pixels in memory, collects `print` output in a string, takes keys and inputs
from lists. Used for tests in Node.

### 8.2 What the UI (B) calls on the Brain (A) — `Engine`

```ts
export interface CompileError { line: number; message: string }

export interface Engine {
  load(source: string): CompileError[];   // [] = OK; errors listed for every bad line
  run(host: Host): Promise<void>;         // resolves on END/STOP/error
  stop(): void;                           // stop button
  onError(cb: (e: CompileError) => void): void;
  getVars(): Record<string, unknown>;     // for a variable watch (Tier 4)
}
```

**Run loop rule (Person A):** run a slice of statements, then `host.present()` and let the
browser breathe via `requestAnimationFrame`. `WAIT` always ends the slice. The page must never
freeze, even on `10 GOTO 10`.

**Fast path (Person A):** in a slice, call `host.pset` directly — no allocation per pixel.
Person B's `pset` must be a plain array write (no canvas calls inside it).

---

## 9. Tests (Person C owns, everyone runs)

- One test = `tests/<name>.bas` + `tests/<name>.expected.txt` (the exact `PRINT` output).
- Graphics tests may add `tests/<name>.pixels.txt`: lines of `x,y,colour` that must match.
- `npm test` runs every test in Node with `HeadlessHost`. **Run it before every merge.**
- Starter tests (from the deck): `sum` → `SUM=385`, `rings` (nine circles), `move-dot`.

---

## 10. Benchmarks (Person C records)

`npm run bench` runs the two deck benchmarks. Write the results in `BENCHMARKS.md` after every
speed change:

```
| Time  | Change           | Statements/s | Pixels/s |
|-------|------------------|--------------|----------|
| 1:50  | first working    |              |          |
```

Targets: Snake needs thousands/s · Plasma at 30 fps needs ~20M statements/s and ~2M pixels/s ·
Mandelbrot full screen in under 2 s. **If a change doesn't move the numbers, undo it.**

---

## 11. Delivery

- `npm run build` → **one file**: `dist/index.html`. It must work opened directly from disk.
- The demo runs from that file, with the BASIC source visible next to the screen.

---

## 12. Team rules

1. Only edit your own folder. Everything shared goes through this file.
2. Say out loud what you're about to ask Claude before you type it.
3. Merge at least every 30 minutes, after `npm test` passes.
4. Two-minute check-in every 30 minutes: what works, what's stuck, what's next.
5. **If Snake is not running at T+1:45, everyone stops and helps.**
