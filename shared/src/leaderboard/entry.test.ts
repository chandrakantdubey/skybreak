import { describe, expect, it } from "vitest";
import { buildEntry } from "./entry";

describe("buildEntry", () => {
  it("scores the run, ranks it and stamps the day", () => {
    const entry = buildEntry(
      {
        initials: "ABC",
        stats: {
          flick: { spawned: 20, hits: 20, clicks: 20, hitTimesMs: Array(20).fill(250) },
          track: { onTargetMs: 15000, totalMs: 30000 },
          react: { reactionTimesMs: [200], falseStarts: 0 },
        },
      },
      "id-1",
      new Date(2026, 4, 10, 12, 0, 0),
    );
    expect(entry).toMatchObject({
      id: "id-1",
      initials: "ABC",
      day: "2026-05-10",
      score: { flick: 1000, track: 500, react: 1000, total: 2500 },
      rank: "Stratosphere",
    });
    expect(new Date(entry.at).getTime()).toBe(new Date(2026, 4, 10, 12, 0, 0).getTime());
  });
});
