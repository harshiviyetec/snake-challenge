// Owner: Person B. Live numbers for the stats pill under the screen: frames per second and run time.
// A "frame" is one present() call, i.e. one picture shown on the screen. The numbers are shown
// without a good/bad colour: a game that redraws 10 times a second on purpose (Snake's
// `wait 100 ms`) is not slow.

export interface StatsSample {
  /** Frames shown per second, over roughly the last second; null until there's enough time to tell. */
  fps: number | null;
  /** Seconds since Run. */
  seconds: number;
  /** Frames shown since Run. */
  frames: number;
}

/** How far back the fps average looks. */
const WINDOW_MS = 1000;
/** Below this much time an fps number would be noise (2 frames in 6 ms is not "300 fps"). */
const MIN_SPAN_MS = 250;

export class RunStats {
  private startMs = 0;
  private startFrames = 0;
  private history: { ms: number; frames: number }[] = [];

  start(nowMs: number, frames: number): void {
    this.startMs = nowMs;
    this.startFrames = frames;
    this.history = [{ ms: nowMs, frames }];
  }

  sample(nowMs: number, frames: number): StatsSample {
    this.history.push({ ms: nowMs, frames });
    while (this.history.length > 2 && nowMs - this.history[1].ms >= WINDOW_MS) this.history.shift();
    const oldest = this.history[0];
    const span = nowMs - oldest.ms;
    const fps = span >= MIN_SPAN_MS ? Math.max(0, Math.round(((frames - oldest.frames) * 1000) / span)) : null;
    return {
      fps,
      seconds: Math.max(0, (nowMs - this.startMs) / 1000),
      frames: frames - this.startFrames,
    };
  }
}

/** 7.25 → "7.2 s", 75 → "1:15". Cuts off rather than rounds, so the timer never runs ahead. */
export function formatSeconds(s: number): string {
  if (s < 60) return `${(Math.floor(s * 10) / 10).toFixed(1)} s`;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
