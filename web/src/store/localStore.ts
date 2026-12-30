import {
  buildEntry,
  checkPlausibility,
  dayKey,
  percentile,
  topEntries,
  type ScoreEntry,
  type Submission,
} from "@skybreak/shared";
import type { LeaderboardStore, Percentiles, Scope } from "./types";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LocalStoreOptions {
  storage: KeyValueStorage;
  now?: () => Date;
  makeId?: () => string;
}

const KEY = "skybreak.scores";

export function createLocalStore(options: LocalStoreOptions): LeaderboardStore {
  const now = options.now ?? (() => new Date());
  const makeId = options.makeId ?? (() => crypto.randomUUID());

  const load = (): ScoreEntry[] => {
    try {
      const parsed: unknown = JSON.parse(options.storage.getItem(KEY) ?? "[]");
      return Array.isArray(parsed) ? (parsed as ScoreEntry[]) : [];
    } catch {
      return [];
    }
  };

  const scoped = (scope: Scope): ScoreEntry[] => {
    const entries = load();
    return scope === "all" ? entries : entries.filter((e) => e.day === dayKey(now()));
  };

  const percentiles = (total: number): Percentiles => ({
    today: percentile(total, scoped("today")),
    allTime: percentile(total, scoped("all")),
  });

  return {
    async submit(submission: Submission) {
      const plausible = checkPlausibility(submission.stats);
      if (!plausible.ok) throw new Error(plausible.reason);
      const entry = buildEntry(submission, makeId(), now());
      const before = percentiles(entry.score.total);
      options.storage.setItem(KEY, JSON.stringify([...load(), entry]));
      return { entry, percentile: before };
    },
    async top(scope, limit) {
      return topEntries(scoped(scope), limit);
    },
    async percentile(total) {
      return percentiles(total);
    },
  };
}
