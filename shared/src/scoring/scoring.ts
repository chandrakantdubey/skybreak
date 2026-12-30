import { SCORING } from "../config/scoring";
import type { FlickStats, ReactStats, RunScore, RunStats, TrackStats } from "./types";

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const ratio = (part: number, whole: number): number => (whole > 0 ? clamp01(part / whole) : 0);

export function median(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] as number;
  return sorted.length % 2 === 1 ? upper : ((sorted[mid - 1] as number) + upper) / 2;
}

function speedFactor(valueMs: number, fastMs: number, slowMs: number): number {
  return clamp01((slowMs - valueMs) / (slowMs - fastMs));
}

export function scoreFlick(stats: FlickStats): number {
  const flick = SCORING.flick;
  const medianHit = median(stats.hitTimesMs);
  if (medianHit === undefined) return 0;
  const hitRate = ratio(stats.hits, stats.spawned);
  const precision = ratio(stats.hits, stats.clicks);
  const speed = speedFactor(medianHit, flick.fastHitMs, flick.slowHitMs);
  const weighted =
    flick.hitRateWeight * hitRate + flick.precisionWeight * precision + flick.speedWeight * speed;
  return Math.round(SCORING.phaseMax * weighted);
}

export function scoreTrack(stats: TrackStats): number {
  return Math.round(SCORING.phaseMax * ratio(stats.onTargetMs, stats.totalMs));
}

export function scoreReact(stats: ReactStats): number {
  const { fastMs, slowMs, falseStartPenalty } = SCORING.react;
  const medianReaction = median(stats.reactionTimesMs);
  if (medianReaction === undefined) return 0;
  const base = SCORING.phaseMax * speedFactor(medianReaction, fastMs, slowMs);
  return Math.max(0, Math.round(base - falseStartPenalty * stats.falseStarts));
}

export function scoreRun(stats: RunStats): RunScore {
  const flick = scoreFlick(stats.flick);
  const track = scoreTrack(stats.track);
  const react = scoreReact(stats.react);
  return { flick, track, react, total: flick + track + react };
}
