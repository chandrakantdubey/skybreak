import type { LeaderboardStore } from "./types";

export interface ResilientStore extends LeaderboardStore {
  readonly online: boolean;
}

export function createResilientStore(
  primary: LeaderboardStore,
  fallback: LeaderboardStore,
): ResilientStore {
  let online = true;

  const run = async <T>(call: (store: LeaderboardStore) => Promise<T>): Promise<T> => {
    try {
      const result = await call(primary);
      online = true;
      return result;
    } catch (error) {
      if ((error as { rejected?: boolean }).rejected) throw error;
      online = false;
      return call(fallback);
    }
  };

  return {
    get online() {
      return online;
    },
    submit: (submission) => run((store) => store.submit(submission)),
    top: (scope, limit) => run((store) => store.top(scope, limit)),
    percentile: (total) => run((store) => store.percentile(total)),
  };
}
