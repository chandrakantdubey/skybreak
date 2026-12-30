import { describe, expect, it } from "vitest";
import { createTrackGame, type TrackConfig } from "./trackGame";

const config: TrackConfig = {
  bounds: { width: 1000, height: 600 },
  radius: 60,
  margin: 100,
  minSpeed: 100,
  maxSpeed: 300,
  turnIntervalMs: { min: 600, max: 1400 },
  durationMs: 3000,
};

describe("createTrackGame", () => {
  it("accumulates on-target time only while the button is held over the drone", () => {
    const game = createTrackGame(1, config);
    game.update(16, { x: -1000, y: -1000, down: true });
    const { drone } = game;
    game.update(100, { x: drone.x, y: drone.y, down: false });
    const before = game.stats.onTargetMs;
    expect(before).toBe(0);
    game.update(100, { ...game.drone, down: true });
    expect(game.stats.onTargetMs).toBeGreaterThan(0);
  });

  it("does not credit time when the reticle is outside the radius", () => {
    const game = createTrackGame(2, config);
    game.update(16, { x: 0, y: 0, down: true });
    game.update(500, { x: game.drone.x + config.radius * 2, y: game.drone.y, down: true });
    expect(game.stats.onTargetMs).toBe(0);
  });

  it("reaches full credit for a perfect follower", () => {
    const game = createTrackGame(3, config);
    game.update(1, { x: 0, y: 0, down: false });
    while (!game.done) game.update(16, { ...game.drone, down: true });
    expect(game.stats.totalMs).toBe(config.durationMs);
    expect(game.stats.onTargetMs / game.stats.totalMs).toBeGreaterThan(0.95);
  });

  it("clamps total time to the configured duration", () => {
    const game = createTrackGame(4, config);
    for (let i = 0; i < 1000; i++) game.update(50, { x: 0, y: 0, down: false });
    expect(game.done).toBe(true);
    expect(game.stats.totalMs).toBe(config.durationMs);
  });

  it("is deterministic for a seed", () => {
    const run = () => {
      const game = createTrackGame(5, config);
      for (let i = 0; i < 100; i++) game.update(16, { x: 0, y: 0, down: false });
      return game.drone;
    };
    expect(run()).toEqual(run());
  });
});
