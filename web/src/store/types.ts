import type { ScoreEntry, Submission } from "@skybreak/shared";

export type Scope = "today" | "all";

export interface Percentiles {
  today: number;
  allTime: number;
}

export interface SubmitResult {
  entry: ScoreEntry;
  percentile: Percentiles;
}

export interface LeaderboardStore {
  submit(submission: Submission): Promise<SubmitResult>;
  top(scope: Scope, limit: number): Promise<ScoreEntry[]>;
  percentile(total: number): Promise<Percentiles>;
}

export class RejectedError extends Error {
  readonly rejected = true;
}

export interface BoardStore extends LeaderboardStore {
  readonly mode: "server" | "local";
  readonly online: boolean;
}
