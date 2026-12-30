import type { Submission } from "@skybreak/shared";
import type { KeyValueStorage } from "./localStore";

export interface PendingQueue {
  readonly size: number;
  add(submission: Submission): void;
  peek(): Submission | undefined;
  shift(): void;
}

const KEY = "skybreak.pending";

export function createPendingQueue(storage: KeyValueStorage): PendingQueue {
  const load = (): Submission[] => {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? "[]");
      return Array.isArray(parsed) ? (parsed as Submission[]) : [];
    } catch {
      return [];
    }
  };
  const save = (items: Submission[]): void => storage.setItem(KEY, JSON.stringify(items));

  return {
    get size() {
      return load().length;
    },
    add: (submission) => save([...load(), submission]),
    peek: () => load()[0],
    shift: () => save(load().slice(1)),
  };
}
