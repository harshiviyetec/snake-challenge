// Owner: Person B. SOUND freq, ms via a WebAudio square wave — CONTRACT.md §3.5.
// Sounds never pause the program; several can overlap.

const VOLUME = 0.06;
const MAX_MS = 10_000;

export class Sound {
  private ctx: AudioContext | null = null;
  private readonly playing = new Set<OscillatorNode>();

  /** Browsers only allow audio after a click, so call this from the RUN button. */
  unlock(): void {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
    } catch {
      this.ctx = null; // no audio on this device: SOUND just stays silent
    }
  }

  play(freq: number, ms: number): void {
    const ctx = this.ctx;
    if (!ctx || !Number.isFinite(freq) || !Number.isFinite(ms) || freq <= 0 || ms <= 0) return;

    const f = Math.min(Math.max(freq, 20), 20_000);
    const dur = Math.min(ms, MAX_MS) / 1000;
    const t = ctx.currentTime;
    const fade = Math.min(0.005, dur / 4); // tiny fade in/out so beeps don't click

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(VOLUME, t + fade);
    gain.gain.setValueAtTime(VOLUME, t + dur - fade);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(gain).connect(ctx.destination);

    this.playing.add(osc);
    osc.onended = () => this.playing.delete(osc);
    osc.start(t);
    osc.stop(t + dur);
  }

  /** Silence everything (STOP button). */
  stopAll(): void {
    for (const osc of this.playing) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    this.playing.clear();
  }
}
