export interface Settings {
  sound: boolean;
  volume: number;
  reducedMotion: boolean;
}

export interface SettingsStore {
  get(): Settings;
  update(patch: Partial<Settings>): void;
  subscribe(listener: (settings: Settings) => void): () => void;
}

interface Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = "skybreak.settings";

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export function createSettings(storage: Storage, prefersReducedMotion: boolean): SettingsStore {
  const defaults: Settings = { sound: true, volume: 0.6, reducedMotion: prefersReducedMotion };

  const load = (): Settings => {
    try {
      const stored = JSON.parse(storage.getItem(KEY) ?? "{}") as Partial<Settings>;
      return { ...defaults, ...stored, volume: clamp01(stored.volume ?? defaults.volume) };
    } catch {
      return defaults;
    }
  };

  let current = load();
  const listeners = new Set<(settings: Settings) => void>();

  return {
    get: () => current,
    update(patch) {
      current = { ...current, ...patch, volume: clamp01(patch.volume ?? current.volume) };
      storage.setItem(KEY, JSON.stringify(current));
      for (const listener of listeners) listener(current);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
