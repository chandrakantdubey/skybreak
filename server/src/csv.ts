import type { ScoreEntry } from "@skybreak/shared";

const HEADER = "at,day,initials,rank,flick,track,react,total";

export function toCsv(entries: readonly ScoreEntry[]): string {
  const rows = entries.map((e) =>
    [e.at, e.day, e.initials, e.rank, e.score.flick, e.score.track, e.score.react, e.score.total].join(","),
  );
  return [HEADER, ...rows].join("\n") + "\n";
}
