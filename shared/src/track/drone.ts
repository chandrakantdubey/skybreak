import { createRng } from "../random/rng";

export interface Point {
  x: number;
  y: number;
}

export interface DroneOptions {
  bounds: { width: number; height: number };
  margin: number;
  minSpeed: number;
  maxSpeed: number;
  turnIntervalMs: { min: number; max: number };
}

export interface Drone {
  step(dtMs: number): Point;
}

export function createDrone(seed: number, options: DroneOptions): Drone {
  const rng = createRng(seed);
  const { bounds, margin, minSpeed, maxSpeed, turnIntervalMs } = options;
  const minX = margin;
  const maxX = bounds.width - margin;
  const minY = margin;
  const maxY = bounds.height - margin;

  let x = rng.range(minX, maxX);
  let y = rng.range(minY, maxY);
  let vx = 0;
  let vy = 0;
  let untilTurnMs = 0;

  const turn = (): void => {
    const heading = rng.range(0, Math.PI * 2);
    const speed = rng.range(minSpeed, maxSpeed);
    vx = Math.cos(heading) * speed;
    vy = Math.sin(heading) * speed;
    untilTurnMs = rng.range(turnIntervalMs.min, turnIntervalMs.max);
  };
  turn();

  return {
    step(dtMs) {
      untilTurnMs -= dtMs;
      if (untilTurnMs <= 0) turn();
      const dt = dtMs / 1000;
      x += vx * dt;
      y += vy * dt;
      if (x < minX || x > maxX) {
        x = Math.min(maxX, Math.max(minX, x));
        vx = -vx;
      }
      if (y < minY || y > maxY) {
        y = Math.min(maxY, Math.max(minY, y));
        vy = -vy;
      }
      return { x, y };
    },
  };
}
