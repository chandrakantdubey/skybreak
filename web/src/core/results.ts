import { SCORING, median, rankFor, scoreRun, type Rank, type RunScore, type RunStats } from "@skybreak/shared";

export interface RunSummary {
  stats: RunStats;
  score: RunScore;
  rank: Rank;
  profile: { flick: number; track: number; react: number };
  numbers: { accuracyPct: number; onTargetPct: number; medianReactionMs: number | undefined };
}

const pct = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function summarizeRun(stats: RunStats): RunSummary {
  const score = scoreRun(stats);
  const reaction = median(stats.react.reactionTimesMs);
  return {
    stats,
    score,
    rank: rankFor(score.total),
    profile: {
      flick: score.flick / SCORING.phaseMax,
      track: score.track / SCORING.phaseMax,
      react: score.react / SCORING.phaseMax,
    },
    numbers: {
      accuracyPct: pct(stats.flick.hits, stats.flick.clicks),
      onTargetPct: pct(stats.track.onTargetMs, stats.track.totalMs),
      medianReactionMs: reaction === undefined ? undefined : Math.round(reaction),
    },
  };
}
