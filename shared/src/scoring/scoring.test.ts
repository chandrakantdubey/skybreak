import { describe, expect, it } from "vitest";
import { median, scoreFlick, scoreReact, scoreRun, scoreTrack } from "./scoring";

describe("median", () => {
  it("returns the middle of an odd list", () => {
    expect(median([300, 100, 200])).toBe(200);
  });

  it("averages the middle pair of an even list", () => {
    expect(median([100, 200, 300, 400])).toBe(250);
  });

  it("returns undefined for an empty list", () => {
    expect(median([])).toBeUndefined();
  });
});

describe("scoreFlick", () => {
  it("gives a perfect score for every target hit instantly with no misses", () => {
    const stats = { spawned: 20, hits: 20, clicks: 20, hitTimesMs: Array(20).fill(250) };
    expect(scoreFlick(stats)).toBe(1000);
  });

  it("gives zero when nothing was hit", () => {
    const stats = { spawned: 20, hits: 0, clicks: 5, hitTimesMs: [] };
    expect(scoreFlick(stats)).toBe(0);
  });

  it("gives zero when no targets spawned", () => {
    expect(scoreFlick({ spawned: 0, hits: 0, clicks: 0, hitTimesMs: [] })).toBe(0);
  });

  it("rewards precision over spraying", () => {
    const precise = { spawned: 20, hits: 10, clicks: 10, hitTimesMs: Array(10).fill(600) };
    const spray = { spawned: 20, hits: 10, clicks: 40, hitTimesMs: Array(10).fill(600) };
    expect(scoreFlick(precise)).toBeGreaterThan(scoreFlick(spray));
  });

  it("rewards faster hits", () => {
    const fast = { spawned: 20, hits: 10, clicks: 10, hitTimesMs: Array(10).fill(300) };
    const slow = { spawned: 20, hits: 10, clicks: 10, hitTimesMs: Array(10).fill(900) };
    expect(scoreFlick(fast)).toBeGreaterThan(scoreFlick(slow));
  });

  it("matches a known mid-range profile", () => {
    const stats = { spawned: 20, hits: 12, clicks: 16, hitTimesMs: Array(12).fill(625) };
    expect(scoreFlick(stats)).toBe(625);
  });
});

describe("scoreTrack", () => {
  it("scores full time on target as 1000", () => {
    expect(scoreTrack({ onTargetMs: 30000, totalMs: 30000 })).toBe(1000);
  });

  it("scores half the time on target as 500", () => {
    expect(scoreTrack({ onTargetMs: 15000, totalMs: 30000 })).toBe(500);
  });

  it("scores zero for an empty phase", () => {
    expect(scoreTrack({ onTargetMs: 0, totalMs: 0 })).toBe(0);
  });

  it("clamps on-target time above the total", () => {
    expect(scoreTrack({ onTargetMs: 40000, totalMs: 30000 })).toBe(1000);
  });
});

describe("scoreReact", () => {
  it("gives 1000 for a median at or below the fast bound", () => {
    expect(scoreReact({ reactionTimesMs: [150, 180, 200], falseStarts: 0 })).toBe(1000);
  });

  it("gives 0 for a median at or above the slow bound", () => {
    expect(scoreReact({ reactionTimesMs: [600, 700, 800], falseStarts: 0 })).toBe(0);
  });

  it("interpolates between the bounds", () => {
    expect(scoreReact({ reactionTimesMs: [390, 390, 390], falseStarts: 0 })).toBe(500);
  });

  it("deducts points per false start", () => {
    expect(scoreReact({ reactionTimesMs: [200], falseStarts: 2 })).toBe(800);
  });

  it("never goes below zero", () => {
    expect(scoreReact({ reactionTimesMs: [500], falseStarts: 10 })).toBe(0);
  });

  it("gives zero when no valid reaction was recorded", () => {
    expect(scoreReact({ reactionTimesMs: [], falseStarts: 0 })).toBe(0);
  });
});

describe("scoreRun", () => {
  it("sums the three phases", () => {
    const score = scoreRun({
      flick: { spawned: 20, hits: 20, clicks: 20, hitTimesMs: Array(20).fill(250) },
      track: { onTargetMs: 15000, totalMs: 30000 },
      react: { reactionTimesMs: [200], falseStarts: 0 },
    });
    expect(score).toEqual({ flick: 1000, track: 500, react: 1000, total: 2500 });
  });
});
