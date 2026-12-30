import { LIMITS } from "../config/limits";
import type { RunStats } from "../scoring/types";

export type Plausibility = { ok: true } | { ok: false; reason: string };

const fail = (reason: string): Plausibility => ({ ok: false, reason });

const isCount = (value: number): boolean => Number.isInteger(value) && value >= 0;

const inRange = (values: readonly number[], min: number, max: number): boolean =>
  values.every((value) => Number.isFinite(value) && value >= min && value <= max);

export function checkPlausibility(stats: RunStats): Plausibility {
  const { flick, track, react } = stats;

  if (![flick.spawned, flick.hits, flick.clicks, react.falseStarts].every(isCount)) {
    return fail("counts must be non-negative integers");
  }
  if (flick.hits > flick.clicks) return fail("hits exceed clicks");
  if (flick.hits > flick.spawned) return fail("hits exceed spawned targets");
  if (flick.spawned > LIMITS.flick.maxSpawned) return fail("too many spawned targets");
  if (flick.clicks > LIMITS.flick.maxClicks) return fail("too many clicks");
  if (flick.hitTimesMs.length !== flick.hits) return fail("hit times do not match hits");
  if (!inRange(flick.hitTimesMs, LIMITS.flick.minHitMs, LIMITS.flick.maxHitMs)) {
    return fail("hit time out of human range");
  }

  const { phaseMs, phaseToleranceMs } = LIMITS;
  if (!Number.isFinite(track.totalMs) || !Number.isFinite(track.onTargetMs)) {
    return fail("tracking times must be finite");
  }
  if (Math.abs(track.totalMs - phaseMs) > phaseToleranceMs) {
    return fail("tracking phase length out of range");
  }
  if (track.onTargetMs < 0 || track.onTargetMs > track.totalMs) {
    return fail("on-target time out of range");
  }

  if (!inRange(react.reactionTimesMs, LIMITS.react.minReactionMs, LIMITS.react.maxReactionMs)) {
    return fail("reaction time out of human range");
  }
  if (react.reactionTimesMs.length + react.falseStarts > LIMITS.react.maxAttempts) {
    return fail("too many reaction attempts");
  }

  return { ok: true };
}
