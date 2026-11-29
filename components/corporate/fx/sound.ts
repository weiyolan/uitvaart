/* UI sounds, synthesised with Web Audio (ported from the design's engine).
   The context is created on the first user gesture; until then play() is a no-op. */
export type SoundKey = "lock" | "deny" | "open" | "close" | "tap" | "gulp" | "settle" | "tick";

const GAP: Partial<Record<SoundKey, number>> = { tick: 26, lock: 80, tap: 60, deny: 140, open: 150, close: 150 };

export type Sound = { unlock(): void; play(k: SoundKey, p?: number): void; dispose(): void };

export function createSound(): Sound {
  let ac: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  const last: Partial<Record<SoundKey, number>> = {};

  const unlock = () => {
    if (!ac) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      try {
        ac = new C();
      } catch {
        return;
      }
    }
    if (ac.state === "suspended") ac.resume();
  };

  const play = (k: SoundKey, p = 0) => {
    const c = ac;
    if (!c || c.state !== "running") return;
    const now = performance.now();
    if (now - (last[k] || 0) < (GAP[k] ?? 40)) return;
    last[k] = now;
    const t = c.currentTime;
    const out = c.createGain();
    out.gain.value = 0.9;
    out.connect(c.destination);
    if (!noise) {
      const n = (c.sampleRate * 0.5) | 0;
      noise = c.createBuffer(1, n, c.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    const env = (g: GainNode, dl: number, at: number, dur: number, peak: number) => {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.setValueAtTime(0.0001, t + dl);
      g.gain.exponentialRampToValueAtTime(peak, t + dl + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dl + at + dur);
    };
    const osc = (type: OscillatorType, f0: number, f1: number, dur: number, peak: number, at = 0.004, dl = 0) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t + dl);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dl + at + dur);
      o.connect(g);
      g.connect(out);
      env(g, dl, at, dur, peak);
      o.start(t + dl);
      o.stop(t + dl + at + dur + 0.04);
    };
    const nz = (f0: number, f1: number, q: number, dur: number, peak: number, at = 0.003, dl = 0) => {
      const s = c.createBufferSource();
      const f = c.createBiquadFilter();
      const g = c.createGain();
      s.buffer = noise;
      f.type = "bandpass";
      f.Q.value = q;
      f.frequency.setValueAtTime(f0, t + dl);
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dl + at + dur);
      s.connect(f);
      f.connect(g);
      g.connect(out);
      env(g, dl, at, dur, peak);
      s.start(t + dl);
      s.stop(t + dl + at + dur + 0.04);
    };
    const buzz = (f: number, dur: number, peak: number, dl = 0) => {
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 2;
      lp.frequency.setValueAtTime(1500, t + dl);
      lp.frequency.exponentialRampToValueAtTime(320, t + dl + dur);
      lp.connect(out);
      for (const [ff, m] of [[f, 1], [f * 1.008, 1], [f * 2, 0.25]] as const) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(ff, t + dl);
        o.frequency.exponentialRampToValueAtTime(ff * 0.9, t + dl + dur);
        o.connect(g);
        g.connect(lp);
        env(g, dl, 0.005, dur, peak * m);
        o.start(t + dl);
        o.stop(t + dl + dur + 0.05);
      }
    };
    switch (k) {
      case "lock":
        buzz(124, 0.06, 0.024);
        nz(3400, 0, 7, 0.012, 0.012);
        break;
      case "deny":
        buzz(96, 0.08, 0.05);
        buzz(92, 0.12, 0.05, 0.1);
        break;
      case "open":
        nz(420, 2800, 1.1, 0.24, 0.045, 0.03);
        osc("sine", 196, 294, 0.2, 0.022, 0.02);
        break;
      case "close":
        nz(2600, 460, 1.1, 0.18, 0.035, 0.01);
        osc("sine", 294, 196, 0.16, 0.018);
        break;
      case "tap":
        osc("sine", 900, 540, 0.055, 0.045, 0.003);
        nz(3600, 0, 5, 0.01, 0.014);
        break;
      case "gulp":
        osc("sine", 340, 70, 0.22, 0.05, 0.012);
        nz(1200, 220, 2, 0.12, 0.018, 0.01);
        break;
      case "settle":
        osc("sine", 660, 990, 0.05, 0.018, 0.004);
        break;
      case "tick":
        osc("triangle", 420 + 680 * p, 0, 0.02, 0.032, 0.002);
        break;
    }
  };

  return {
    unlock,
    play,
    dispose() {
      ac?.close().catch(() => {});
      ac = null;
    },
  };
}
