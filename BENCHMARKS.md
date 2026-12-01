# Benchmarks

Run `npm run bench -- "what changed"` after every speed change and paste the row it prints. If a change doesn't move the numbers, undo it.

| Time | Change | Statements/s | Pixels/s | Mandelbrot (s) |
|------|--------|--------------|----------|----------------|
| 12:54 | first working engine | 140,753,878 | 10,759,793 | 0.06 |

Targets: Snake needs thousands/s · Plasma at 30 fps needs ~20M statements/s and ~2M pixels/s · Mandelbrot full screen in under 2 s.
