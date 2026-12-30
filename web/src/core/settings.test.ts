import { describe, expect, it, vi } from "vitest";
import { createSettings } from "./settings";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe("createSettings", () => {
  it("provides defaults", () => {
    expect(createSettings(memoryStorage(), false).get()).toEqual({
      sound: true,
      volume: 0.6,
      reducedMotion: false,
    });
  });

  it("defaults reduced motion to the system preference", () => {
    expect(createSettings(memoryStorage(), true).get().reducedMotion).toBe(true);
  });

  it("persists updates and notifies subscribers", () => {
    const storage = memoryStorage();
    const settings = createSettings(storage, false);
    const listener = vi.fn();
    settings.subscribe(listener);
    settings.update({ sound: false });
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ sound: false }));
    expect(createSettings(storage, false).get().sound).toBe(false);
  });

  it("clamps volume to 0..1", () => {
    const settings = createSettings(memoryStorage(), false);
    settings.update({ volume: 4 });
    expect(settings.get().volume).toBe(1);
    settings.update({ volume: -1 });
    expect(settings.get().volume).toBe(0);
  });

  it("ignores corrupt stored values", () => {
    const storage = memoryStorage({ "skybreak.settings": "{bad" });
    expect(createSettings(storage, false).get().sound).toBe(true);
  });

  it("stops notifying after unsubscribe", () => {
    const settings = createSettings(memoryStorage(), false);
    const listener = vi.fn();
    const off = settings.subscribe(listener);
    off();
    settings.update({ sound: false });
    expect(listener).not.toHaveBeenCalled();
  });
});
