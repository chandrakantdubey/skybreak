import { createRng, type FlickStats, type Rng } from "@skybreak/shared";

export interface FlickConfig {
  bounds: { width: number; height: number };
  radius: number;
  lifeMs: number;
  armMs: number;
  spawnGapMs: { min: number; max: number };
  maxConcurrent: { min: number; max: number };
  margin: number;
  minSeparation: number;
  minDistanceFromPointer: number;
  durationMs: number;
}

export interface FlickTarget {
  id: number;
  x: number;
  y: number;
  radius: number;
  ageMs: number;
}

export interface FlickClickResult {
  hit: boolean;
  target?: FlickTarget;
}

export interface FlickGame {
  readonly targets: readonly FlickTarget[];
  readonly done: boolean;
  readonly elapsedMs: number;
  readonly stats: FlickStats;
  update(dtMs: number): void;
  click(x: number, y: number): FlickClickResult;
}

const PLACEMENT_ATTEMPTS = 30;

export function createFlickGame(seed: number, config: FlickConfig): FlickGame {
  const rng: Rng = createRng(seed);
  let targets: FlickTarget[] = [];
  let nextId = 1;
  let elapsedMs = 0;
  let untilSpawnMs = 0;
  let cap = rng.int(config.maxConcurrent.min, config.maxConcurrent.max);
  let pointer: { x: number; y: number } | undefined;
  let spawned = 0;
  let clicks = 0;
  const hitTimesMs: number[] = [];

  const isFree = (x: number, y: number): boolean => {
    const clear = targets.every(
      (t) => Math.hypot(t.x - x, t.y - y) >= t.radius + config.radius + config.minSeparation,
    );
    const awayFromPointer =
      !pointer || Math.hypot(pointer.x - x, pointer.y - y) >= config.minDistanceFromPointer;
    return clear && awayFromPointer;
  };

  const spawn = (): void => {
    for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
      const x = rng.range(config.margin, config.bounds.width - config.margin);
      const y = rng.range(config.margin, config.bounds.height - config.margin);
      if (!isFree(x, y)) continue;
      targets.push({ id: nextId++, x, y, radius: config.radius, ageMs: 0 });
      spawned += 1;
      return;
    }
  };

  return {
    get targets() {
      return targets;
    },
    get done() {
      return elapsedMs >= config.durationMs && targets.length === 0;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get stats() {
      return { spawned, hits: hitTimesMs.length, clicks, hitTimesMs: [...hitTimesMs] };
    },
    update(dtMs) {
      elapsedMs += dtMs;
      targets = targets.filter((t) => (t.ageMs += dtMs) < config.lifeMs);
      if (elapsedMs >= config.durationMs) return;
      untilSpawnMs -= dtMs;
      if (untilSpawnMs <= 0) {
        untilSpawnMs = rng.range(config.spawnGapMs.min, config.spawnGapMs.max);
        if (targets.length < cap) spawn();
        cap = rng.int(config.maxConcurrent.min, config.maxConcurrent.max);
      }
    },
    click(x, y) {
      clicks += 1;
      pointer = { x, y };
      const hit = targets
        .filter((t) => t.ageMs >= config.armMs && Math.hypot(t.x - x, t.y - y) <= t.radius)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!hit) return { hit: false };
      targets = targets.filter((t) => t.id !== hit.id);
      hitTimesMs.push(hit.ageMs);
      return { hit: true, target: hit };
    },
  };
}
