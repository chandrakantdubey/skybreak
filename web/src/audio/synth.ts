import type { SettingsStore } from "../core/settings";

export type Sound = "pop" | "miss" | "tick" | "go" | "false" | "finish" | "confirm";

export interface Audio {
  unlock(): void;
  play(sound: Sound): void;
  dispose(): void;
}

interface Tone {
  type: OscillatorType;
  from: number;
  to: number;
  durationMs: number;
  delayMs?: number;
  gain?: number;
}

const TONES: Record<Sound, Tone[]> = {
  pop: [{ type: "sine", from: 520, to: 980, durationMs: 90 }],
  miss: [{ type: "triangle", from: 180, to: 120, durationMs: 80, gain: 0.5 }],
  tick: [{ type: "square", from: 660, to: 660, durationMs: 60, gain: 0.3 }],
  go: [{ type: "sine", from: 880, to: 880, durationMs: 140 }],
  false: [{ type: "sawtooth", from: 200, to: 110, durationMs: 220, gain: 0.5 }],
  finish: [
    { type: "sine", from: 523, to: 523, durationMs: 140 },
    { type: "sine", from: 659, to: 659, durationMs: 140, delayMs: 140 },
    { type: "sine", from: 784, to: 784, durationMs: 260, delayMs: 280 },
  ],
  confirm: [
    { type: "sine", from: 600, to: 800, durationMs: 120 },
  ],
};

export function createAudio(
  settings: SettingsStore,
  createContext: () => AudioContext = () => new AudioContext(),
): Audio {
  let context: AudioContext | undefined;

  return {
    unlock() {
      context ??= createContext();
      if (context.state === "suspended") void context.resume();
    },
    play(sound) {
      const { sound: enabled, volume } = settings.get();
      if (!context || !enabled || volume <= 0) return;
      const ctx = context;
      for (const tone of TONES[sound]) {
        const start = ctx.currentTime + (tone.delayMs ?? 0) / 1000;
        const end = start + tone.durationMs / 1000;
        const oscillator = ctx.createOscillator();
        const envelope = ctx.createGain();
        oscillator.type = tone.type;
        oscillator.frequency.setValueAtTime(tone.from, start);
        oscillator.frequency.exponentialRampToValueAtTime(tone.to, end);
        const peak = volume * (tone.gain ?? 1) * 0.4;
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.linearRampToValueAtTime(peak, start + 0.01);
        envelope.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(envelope);
        envelope.connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(end + 0.02);
      }
    },
    dispose() {
      void context?.close();
      context = undefined;
    },
  };
}
