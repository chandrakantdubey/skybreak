import { describe, expect, it } from "vitest";
import { createDrone } from "./drone";

const options = {
  bounds: { width: 1000, height: 600 },
  margin: 50,
  maxSpeed: 300,
  minSpeed: 100,
  turnIntervalMs: { min: 600, max: 1400 },
};

function simulate(seed: number, steps: number, dtMs = 16) {
  const drone = createDrone(seed, options);
  return Array.from({ length: steps }, () => drone.step(dtMs));
}

describe("createDrone", () => {
  it("is deterministic for a seed", () => {
    expect(simulate(5, 200)).toEqual(simulate(5, 200));
  });

  it("differs between seeds", () => {
    expect(simulate(5, 50)).not.toEqual(simulate(6, 50));
  });

  it("stays inside the margin for a full phase", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const p of simulate(seed, 30000 / 16)) {
        expect(p.x).toBeGreaterThanOrEqual(options.margin);
        expect(p.x).toBeLessThanOrEqual(options.bounds.width - options.margin);
        expect(p.y).toBeGreaterThanOrEqual(options.margin);
        expect(p.y).toBeLessThanOrEqual(options.bounds.height - options.margin);
      }
    }
  });

  it("never exceeds the maximum speed", () => {
    const points = simulate(11, 2000);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const speed = Math.hypot(b.x - a.x, b.y - a.y) / 0.016;
      expect(speed).toBeLessThanOrEqual(options.maxSpeed + 1e-6);
    }
  });

  it("changes direction during a phase", () => {
    const points = simulate(8, 600);
    const headings = new Set<number>();
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      headings.add(Math.round(Math.atan2(b.y - a.y, b.x - a.x) * 10));
    }
    expect(headings.size).toBeGreaterThan(3);
  });
});
