import { describe, expect, it } from "vitest";
import { createReactGame, type ReactConfig } from "./reactGame";

const config: ReactConfig = {
  delayMs: { min: 1000, max: 3000 },
  goWindowMs: 1500,
  lockoutMs: 1000,
  anticipationMs: 100,
  durationMs: 30000,
};

function advanceUntilGo(game: ReturnType<typeof createReactGame>, limitMs = 5000) {
  for (let t = 0; t < limitMs && game.phase !== "go"; t += 10) game.update(10);
}

describe("createReactGame", () => {
  it("starts waiting and turns to go after a delay in range", () => {
    const game = createReactGame(1, config);
    expect(game.phase).toBe("wait");
    let elapsed = 0;
    while (game.phase === "wait") {
      game.update(10);
      elapsed += 10;
    }
    expect(elapsed).toBeGreaterThanOrEqual(config.delayMs.min);
    expect(elapsed).toBeLessThanOrEqual(config.delayMs.max + 10);
  });

  it("records the reaction time of a click after go", () => {
    const game = createReactGame(2, config);
    advanceUntilGo(game);
    game.update(250);
    game.click();
    expect(game.stats.reactionTimesMs).toEqual([250]);
    expect(game.phase).toBe("wait");
  });

  it("counts a click while waiting as a false start and locks out", () => {
    const game = createReactGame(3, config);
    game.update(200);
    game.click();
    expect(game.stats.falseStarts).toBe(1);
    expect(game.phase).toBe("lockout");
    game.click();
    expect(game.stats.falseStarts).toBe(1);
    game.update(config.lockoutMs);
    expect(game.phase).toBe("wait");
  });

  it("treats an anticipatory click right after go as a false start", () => {
    const game = createReactGame(4, config);
    advanceUntilGo(game);
    game.update(50);
    game.click();
    expect(game.stats.falseStarts).toBe(1);
    expect(game.stats.reactionTimesMs).toEqual([]);
  });

  it("moves on without a record when go is not answered", () => {
    const game = createReactGame(5, config);
    advanceUntilGo(game);
    game.update(config.goWindowMs + 10);
    expect(game.phase).toBe("wait");
    expect(game.stats.reactionTimesMs).toEqual([]);
    expect(game.stats.falseStarts).toBe(0);
  });

  it("finishes after its duration and ignores further clicks", () => {
    const game = createReactGame(6, config);
    for (let t = 0; t < config.durationMs + 100; t += 10) game.update(10);
    expect(game.done).toBe(true);
    game.click();
    expect(game.stats.falseStarts).toBe(0);
  });

  it("keeps attempts within the plausibility limit for a click spammer", () => {
    const game = createReactGame(7, config);
    while (!game.done) {
      game.update(10);
      game.click();
    }
    const { reactionTimesMs, falseStarts } = game.stats;
    expect(reactionTimesMs.length + falseStarts).toBeLessThanOrEqual(40);
  });

  it("is deterministic for a seed", () => {
    const delays = () => {
      const game = createReactGame(8, config);
      let t = 0;
      while (game.phase === "wait") {
        game.update(10);
        t += 10;
      }
      return t;
    };
    expect(delays()).toBe(delays());
  });
});
