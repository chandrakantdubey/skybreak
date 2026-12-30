import { describe, expect, it } from "vitest";
import type { RunStats } from "../scoring/types";
import { checkPlausibility } from "./plausibility";

const valid: RunStats = {
  flick: { spawned: 30, hits: 20, clicks: 25, hitTimesMs: Array(20).fill(500) },
  track: { onTargetMs: 18000, totalMs: 30000 },
  react: { reactionTimesMs: [250, 300, 280, 310, 260], falseStarts: 1 },
};

const withFlick = (patch: Partial<RunStats["flick"]>): RunStats => ({
  ...valid,
  flick: { ...valid.flick, ...patch },
});

describe("checkPlausibility", () => {
  it("accepts a normal run", () => {
    expect(checkPlausibility(valid)).toEqual({ ok: true });
  });

  it("rejects more hits than clicks", () => {
    expect(checkPlausibility(withFlick({ hits: 26 }))).toMatchObject({ ok: false });
  });

  it("rejects more hits than spawned targets", () => {
    expect(checkPlausibility(withFlick({ spawned: 10 }))).toMatchObject({ ok: false });
  });

  it("rejects hit time lists that do not match the hit count", () => {
    expect(checkPlausibility(withFlick({ hitTimesMs: [500] }))).toMatchObject({ ok: false });
  });

  it("rejects superhuman hit times", () => {
    expect(checkPlausibility(withFlick({ hitTimesMs: Array(20).fill(10) }))).toMatchObject({
      ok: false,
    });
  });

  it("rejects absurd click counts", () => {
    expect(checkPlausibility(withFlick({ clicks: 5000 }))).toMatchObject({ ok: false });
  });

  it("rejects tracking time above the phase length", () => {
    const stats = { ...valid, track: { onTargetMs: 33000, totalMs: 33000 } };
    expect(checkPlausibility(stats)).toMatchObject({ ok: false });
  });

  it("rejects on-target time above total", () => {
    const stats = { ...valid, track: { onTargetMs: 20000, totalMs: 10000 } };
    expect(checkPlausibility(stats)).toMatchObject({ ok: false });
  });

  it("rejects a tracking phase far shorter than 30 seconds", () => {
    const stats = { ...valid, track: { onTargetMs: 1000, totalMs: 2000 } };
    expect(checkPlausibility(stats)).toMatchObject({ ok: false });
  });

  it("rejects reaction times faster than a human", () => {
    const stats = { ...valid, react: { reactionTimesMs: [20, 30], falseStarts: 0 } };
    expect(checkPlausibility(stats)).toMatchObject({ ok: false });
  });

  it("rejects too many reaction attempts", () => {
    const stats = { ...valid, react: { reactionTimesMs: Array(50).fill(300), falseStarts: 0 } };
    expect(checkPlausibility(stats)).toMatchObject({ ok: false });
  });

  it("rejects negative or fractional counts", () => {
    expect(checkPlausibility(withFlick({ clicks: -1 }))).toMatchObject({ ok: false });
    expect(checkPlausibility(withFlick({ hits: 1.5 }))).toMatchObject({ ok: false });
  });

  it("reports a reason", () => {
    const result = checkPlausibility(withFlick({ hits: 26 }));
    expect(result.ok === false && result.reason).toMatch(/hits/);
  });
});
