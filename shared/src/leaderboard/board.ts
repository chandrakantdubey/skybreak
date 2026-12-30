import type { Rank } from "../scoring/rank";
import type { RunScore } from "../scoring/types";

export interface ScoreEntry {
  id: string;
  initials: string;
  day: string;
  at: string;
  score: RunScore;
  rank: Rank;
}

export function topEntries(entries: readonly ScoreEntry[], limit: number): ScoreEntry[] {
  return [...entries]
    .sort((a, b) => b.score.total - a.score.total || a.at.localeCompare(b.at))
    .slice(0, limit);
}

export function percentile(total: number, entries: readonly ScoreEntry[]): number {
  if (entries.length === 0) return 100;
  const lower = entries.filter((e) => e.score.total < total).length;
  return Math.round((lower / entries.length) * 100);
}

export function dayKey(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
