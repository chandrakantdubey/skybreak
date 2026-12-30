import type { Submission } from "@skybreak/shared";
import type { PendingQueue } from "./pendingQueue";
import type { BoardStore, LeaderboardStore, SubmitResult } from "./types";

export interface ResilientStore extends BoardStore {
  flushed(): Promise<void>;
}

const isRejection = (error: unknown): boolean => Boolean((error as { rejected?: boolean }).rejected);

export function createResilientStore(
  primary: LeaderboardStore,
  fallback: LeaderboardStore,
  pending: PendingQueue,
): ResilientStore {
  let online = true;
  let flushing: Promise<void> = Promise.resolve();

  const drain = async (): Promise<void> => {
    for (let next = pending.peek(); next; next = pending.peek()) {
      try {
        await primary.submit(next);
      } catch (error) {
        if (!isRejection(error)) {
          online = false;
          return;
        }
      }
      pending.shift();
    }
  };

  const flush = (): Promise<void> => {
    flushing = flushing.then(drain);
    return flushing;
  };

  const run = async <T>(call: (store: LeaderboardStore) => Promise<T>): Promise<T> => {
    try {
      const result = await call(primary);
      online = true;
      if (pending.size > 0) void flush();
      return result;
    } catch (error) {
      if (isRejection(error)) throw error;
      online = false;
      return call(fallback);
    }
  };

  const saveOffline = async (submission: Submission): Promise<SubmitResult> => {
    online = false;
    pending.add(submission);
    return fallback.submit(submission);
  };

  return {
    mode: "server",
    get online() {
      return online;
    },
    async submit(submission) {
      await flush();
      if (pending.size > 0) return saveOffline(submission);
      try {
        const result = await primary.submit(submission);
        online = true;
        return result;
      } catch (error) {
        if (isRejection(error)) throw error;
        return saveOffline(submission);
      }
    },
    top: (scope, limit) => run((store) => store.top(scope, limit)),
    percentile: (total) => run((store) => store.percentile(total)),
    flushed: () => flushing,
  };
}
