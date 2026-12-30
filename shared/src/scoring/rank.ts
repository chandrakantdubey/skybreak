import { RANKS, SCORING } from "../config/scoring";

export type Rank = (typeof RANKS)[number]["name"];

export function rankFor(total: number): Rank {
  if (!Number.isFinite(total) || total < 0 || total > SCORING.phaseMax * 3) {
    throw new RangeError(`Total score out of range: ${total}`);
  }
  let current: Rank = RANKS[0].name;
  for (const rank of RANKS) {
    if (total >= rank.minTotal) current = rank.name;
  }
  return current;
}
