import { rankFor } from "../scoring/rank";
import { scoreRun } from "../scoring/scoring";
import type { Submission } from "../submission/schema";
import { dayKey, type ScoreEntry } from "./board";

export function buildEntry(submission: Submission, id: string, date: Date): ScoreEntry {
  const score = scoreRun(submission.stats);
  return {
    id,
    initials: submission.initials,
    day: dayKey(date),
    at: date.toISOString(),
    score,
    rank: rankFor(score.total),
  };
}
