import { describe, expect, it } from "vitest";
import { createFlickGame, type FlickConfig } from "./flickGame";

const config: FlickConfig = {
  bounds: { width: 1000, height: 600 },
  radius: 50,
  lifeMs: 1000,
  armMs: 100,
  spawnGapMs: { min: 200, max: 400 },
  maxConcurrent: { min: 1, max: 3 },
  margin: 80,
  minSeparation: 20,
  minDistanceFromPointer: 150,
  durationMs: 5000,
};

function advance(game: ReturnType<typeof createFlickGame>, ms: number, step = 10) {
  for (let t = 0; t < ms; t += step) game.update(step);
}

describe("createFlickGame", () => {
  it("spawns targets within bounds and the concurrency cap", () => {
    const game = createFlickGame(1, config);
    for (let t = 0; t < 4000; t += 10) {
      game.update(10);
      expect(game.targets.length).toBeLessThanOrEqual(3);
      for (const target of game.targets) {
        expect(target.x).toBeGreaterThanOrEqual(config.margin);
        expect(target.x).toBeLessThanOrEqual(config.bounds.width - config.margin);
        expect(target.y).toBeGreaterThanOrEqual(config.margin);
        expect(target.y).toBeLessThanOrEqual(config.bounds.height - config.margin);
      }
    }
    expect(game.stats.spawned).toBeGreaterThan(0);
  });

  it("expires targets after their lifetime without counting a hit", () => {
    const game = createFlickGame(2, config);
    advance(game, 600);
    expect(game.stats.spawned).toBeGreaterThan(0);
    advance(game, 1500);
    expect(game.stats.hits).toBe(0);
    expect(game.targets.every((t) => t.ageMs < config.lifeMs)).toBe(true);
  });

  it("registers a hit with the target age and removes the target", () => {
    const game = createFlickGame(3, config);
    while (game.targets.length === 0) game.update(10);
    advance(game, 200);
    const target = game.targets[0]!;
    const result = game.click(target.x + 10, target.y);
    expect(result.hit).toBe(true);
    expect(game.targets.find((t) => t.id === target.id)).toBeUndefined();
    expect(game.stats.hits).toBe(1);
    expect(game.stats.clicks).toBe(1);
    expect(game.stats.hitTimesMs).toHaveLength(1);
    expect(game.stats.hitTimesMs[0]).toBeGreaterThanOrEqual(config.armMs);
  });

  it("counts a miss as a click without a hit", () => {
    const game = createFlickGame(3, config);
    while (game.targets.length === 0) game.update(10);
    advance(game, 200);
    const target = game.targets[0]!;
    const result = game.click(target.x + config.radius * 3, target.y);
    expect(result.hit).toBe(false);
    expect(game.stats.clicks).toBe(1);
    expect(game.stats.hits).toBe(0);
  });

  it("ignores hits on a target that is not armed yet", () => {
    const game = createFlickGame(4, config);
    while (game.targets.length === 0) game.update(1);
    const target = game.targets[0]!;
    expect(target.ageMs).toBeLessThan(config.armMs);
    expect(game.click(target.x, target.y).hit).toBe(false);
  });

  it("does not spawn within the minimum distance of the last pointer position", () => {
    const game = createFlickGame(5, config);
    const pointer = { x: 500, y: 300 };
    game.click(pointer.x, pointer.y);
    for (let t = 0; t < 4000; t += 10) {
      game.update(10);
      for (const target of game.targets) {
        if (target.ageMs < 20) {
          expect(Math.hypot(target.x - pointer.x, target.y - pointer.y)).toBeGreaterThanOrEqual(
            config.minDistanceFromPointer,
          );
        }
      }
    }
  });

  it("finishes after its duration and stops spawning", () => {
    const game = createFlickGame(6, config);
    advance(game, config.durationMs + 1000);
    expect(game.done).toBe(true);
    const spawned = game.stats.spawned;
    advance(game, 1000);
    expect(game.stats.spawned).toBe(spawned);
    expect(game.targets).toHaveLength(0);
  });

  it("produces stats consistent with the plausibility rules for an instant-clicking bot", () => {
    const game = createFlickGame(7, config);
    while (!game.done) {
      game.update(10);
      for (const target of [...game.targets]) game.click(target.x, target.y);
    }
    const { stats } = game;
    expect(stats.hits).toBeLessThanOrEqual(stats.clicks);
    expect(stats.hits).toBeLessThanOrEqual(stats.spawned);
    expect(stats.hitTimesMs).toHaveLength(stats.hits);
    expect(Math.min(...stats.hitTimesMs)).toBeGreaterThanOrEqual(config.armMs);
  });

  it("is deterministic for a seed", () => {
    const run = () => {
      const game = createFlickGame(9, config);
      advance(game, 3000);
      return game.targets.map((t) => [t.x, t.y]);
    };
    expect(run()).toEqual(run());
  });
});
