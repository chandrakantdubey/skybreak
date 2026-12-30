import type { ScoreEntry } from "@skybreak/shared";
import { RejectedError, type LeaderboardStore, type Percentiles, type SubmitResult } from "./types";

type FetchFn = typeof fetch;

async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const reason = (body as { error?: string }).error ?? `request failed (${response.status})`;
    throw response.status < 500 ? new RejectedError(reason) : new Error(reason);
  }
  return body as T;
}

export function createServerStore(baseUrl: string, fetchFn: FetchFn = fetch): LeaderboardStore {
  return {
    async submit(submission) {
      const response = await fetchFn(`${baseUrl}/api/scores`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(submission),
      });
      return readJson<SubmitResult>(response);
    },
    async top(scope, limit) {
      const response = await fetchFn(`${baseUrl}/api/scores?scope=${scope}&limit=${limit}`);
      return (await readJson<{ entries: ScoreEntry[] }>(response)).entries;
    },
    async percentile(total) {
      const response = await fetchFn(`${baseUrl}/api/percentile?total=${total}`);
      return readJson<Percentiles>(response);
    },
  };
}
