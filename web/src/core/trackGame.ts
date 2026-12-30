import { createDrone, type Point, type TrackStats } from "@skybreak/shared";

export interface TrackConfig {
  bounds: { width: number; height: number };
  radius: number;
  margin: number;
  minSpeed: number;
  maxSpeed: number;
  turnIntervalMs: { min: number; max: number };
  durationMs: number;
}

export interface PointerState extends Point {
  down: boolean;
}

export interface TrackGame {
  readonly drone: Point;
  readonly radius: number;
  readonly done: boolean;
  readonly onTarget: boolean;
  readonly stats: TrackStats;
  update(dtMs: number, pointer: PointerState): void;
}

export function createTrackGame(seed: number, config: TrackConfig): TrackGame {
  const source = createDrone(seed, config);
  let drone: Point = { x: config.bounds.width / 2, y: config.bounds.height / 2 };
  let totalMs = 0;
  let onTargetMs = 0;
  let onTarget = false;

  return {
    get drone() {
      return drone;
    },
    radius: config.radius,
    get done() {
      return totalMs >= config.durationMs;
    },
    get onTarget() {
      return onTarget;
    },
    get stats() {
      return { onTargetMs, totalMs };
    },
    update(dtMs, pointer) {
      const step = Math.min(dtMs, config.durationMs - totalMs);
      if (step <= 0) return;
      drone = source.step(step);
      totalMs += step;
      onTarget =
        pointer.down && Math.hypot(pointer.x - drone.x, pointer.y - drone.y) <= config.radius;
      if (onTarget) onTargetMs += step;
    },
  };
}
