import { describe, expect, it } from "vitest";
import type { Submission } from "@skybreak/shared";
import { createPendingQueue } from "./pendingQueue";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const submission = (initials: string) => ({ initials, stats: {} }) as unknown as Submission;

describe("createPendingQueue", () => {
  it("keeps submissions in order", () => {
    const queue = createPendingQueue(memoryStorage());
    queue.add(submission("AAA"));
    queue.add(submission("BBB"));
    expect(queue.peek()?.initials).toBe("AAA");
    expect(queue.size).toBe(2);
  });

  it("removes the oldest submission on shift", () => {
    const queue = createPendingQueue(memoryStorage());
    queue.add(submission("AAA"));
    queue.add(submission("BBB"));
    queue.shift();
    expect(queue.peek()?.initials).toBe("BBB");
    expect(queue.size).toBe(1);
  });

  it("survives a page reload", () => {
    const storage = memoryStorage();
    createPendingQueue(storage).add(submission("AAA"));
    expect(createPendingQueue(storage).peek()?.initials).toBe("AAA");
  });

  it("starts empty when storage is corrupt", () => {
    const queue = createPendingQueue(memoryStorage({ "skybreak.pending": "{bad" }));
    expect(queue.size).toBe(0);
    expect(queue.peek()).toBeUndefined();
  });
});
