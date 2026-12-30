import { describe, expect, it } from "vitest";
import { parseSubmission } from "./schema";

const body = {
  initials: "abc",
  stats: {
    flick: { spawned: 30, hits: 2, clicks: 3, hitTimesMs: [400, 500] },
    track: { onTargetMs: 1000, totalMs: 30000 },
    react: { reactionTimesMs: [250], falseStarts: 0 },
  },
};

describe("parseSubmission", () => {
  it("accepts a valid body and normalizes initials", () => {
    const result = parseSubmission(body);
    expect(result.ok && result.value.initials).toBe("ABC");
  });

  it("rejects missing stats", () => {
    expect(parseSubmission({ initials: "ABC" }).ok).toBe(false);
  });

  it("rejects non-numeric stats", () => {
    const bad = { ...body, stats: { ...body.stats, track: { onTargetMs: "a", totalMs: 1 } } };
    expect(parseSubmission(bad).ok).toBe(false);
  });

  it("rejects invalid initials", () => {
    expect(parseSubmission({ ...body, initials: "A1" }).ok).toBe(false);
    expect(parseSubmission({ ...body, initials: "SEX" }).ok).toBe(false);
  });

  it("rejects non-object input", () => {
    expect(parseSubmission(null).ok).toBe(false);
    expect(parseSubmission("x").ok).toBe(false);
  });
});
