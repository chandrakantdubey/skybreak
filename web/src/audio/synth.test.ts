import { describe, expect, it, vi } from "vitest";
import { createSettings } from "../core/settings";
import { createAudio } from "./synth";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function fakeContext() {
  const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const context = {
    currentTime: 0,
    state: "running",
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    createGain: () => ({ gain: param(), connect: vi.fn() }),
    createOscillator: () => {
      const oscillator = {
        type: "sine",
        frequency: param(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as null | (() => void),
      };
      oscillators.push(oscillator);
      return oscillator;
    },
  };
  return { context, oscillators };
}

describe("createAudio", () => {
  it("creates no audio context until unlocked", () => {
    const factory = vi.fn();
    const audio = createAudio(createSettings(memoryStorage(), false), factory);
    audio.play("pop");
    expect(factory).not.toHaveBeenCalled();
  });

  it("plays scheduled oscillators once unlocked", () => {
    const { context, oscillators } = fakeContext();
    const audio = createAudio(createSettings(memoryStorage(), false), () => context as never);
    audio.unlock();
    audio.play("pop");
    expect(oscillators.length).toBeGreaterThan(0);
    expect(oscillators[0]!.start).toHaveBeenCalled();
    expect(oscillators[0]!.stop).toHaveBeenCalled();
  });

  it("stays silent when sound is off", () => {
    const { context, oscillators } = fakeContext();
    const settings = createSettings(memoryStorage(), false);
    const audio = createAudio(settings, () => context as never);
    audio.unlock();
    settings.update({ sound: false });
    audio.play("pop");
    expect(oscillators).toHaveLength(0);
  });

  it("closes the context on dispose", () => {
    const { context } = fakeContext();
    const audio = createAudio(createSettings(memoryStorage(), false), () => context as never);
    audio.unlock();
    audio.dispose();
    expect(context.close).toHaveBeenCalled();
  });
});
