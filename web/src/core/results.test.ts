import { describe, expect, it } from "vitest";
import type { RunStats } from "@skybreak/shared";
import { summarizeRun } from "./results";

const stats: RunStats = {
  flick: { spawned: 20, hits: 12, clicks: 16, hitTimesMs: Array(12).fill(600) },
  track: { onTargetMs: 21000, totalMs: 30000 },
  react: { reactionTimesMs: [300, 250, 280], falseStarts: 1 },
};

describe("summarizeRun", () => {
  it("normalizes the three axes to 0..1 for the profile", () => {
    const summary = summarizeRun(stats);
    for (const value of Object.values(summary.profile)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(summary.profile.track).toBeCloseTo(0.7);
  });

  it("reports three plain numbers", () => {
    const summary = summarizeRun(stats);
    expect(summary.numbers).toEqual({ accuracyPct: 75, onTargetPct: 70, medianReactionMs: 280 });
  });

  it("carries the score and rank", () => {
    const summary = summarizeRun(stats);
    expect(summary.score.total).toBe(summary.score.flick + summary.score.track + summary.score.react);
    expect(summary.rank).toBeTypeOf("string");
  });

  it("handles a run with no clicks or reactions", () => {
    const empty: RunStats = {
      flick: { spawned: 10, hits: 0, clicks: 0, hitTimesMs: [] },
      track: { onTargetMs: 0, totalMs: 30000 },
      react: { reactionTimesMs: [], falseStarts: 0 },
    };
    const summary = summarizeRun(empty);
    expect(summary.numbers).toEqual({ accuracyPct: 0, onTargetPct: 0, medianReactionMs: undefined });
    expect(summary.rank).toBe("Mist");
  });
});
