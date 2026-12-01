# BASIC Snake Challenge

A BASIC interpreter in the browser, and Snake written in it. The rules of the team are in [CONTRACT.md](CONTRACT.md).

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install packages (once) |
| `npm run dev` | Start the page with live reload |
| `npm test` | Run all tests — **before every merge** |
| `npm run build` | Make the single file `dist/index.html` for the demo |
| `npm run bench` | Run the speed tests, then update BENCHMARKS.md |

## Who owns what

- `src/engine/` — Person A (the brain)
- `src/host/`, `src/ui/`, `index.html`, build setup — Person B (the body)
- `programs/`, `tests/`, `BENCHMARKS.md` — Person C (the player)
