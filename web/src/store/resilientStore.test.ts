import { describe, expect, it, vi } from "vitest";
import type { Submission } from "@skybreak/shared";
import { createPendingQueue } from "./pendingQueue";
import { createResilientStore } from "./resilientStore";
import type { LeaderboardStore } from "./types";

const submission = {} as Submission;

function memoryQueue() {
  const data = new Map<string, string>();
  return createPendingQueue({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  });
}

const sub = (initials: string) => ({ initials }) as unknown as Submission;
const down = () => new Error("down");
const rejected = () => Object.assign(new Error("hits exceed clicks"), { rejected: true });

function fakeStore(overrides: Partial<LeaderboardStore> = {}): LeaderboardStore {
  return {
    submit: vi.fn().mockResolvedValue({ entry: { id: "x" }, percentile: { today: 1, allTime: 1 } }),
    top: vi.fn().mockResolvedValue([]),
    percentile: vi.fn().mockResolvedValue({ today: 1, allTime: 1 }),
    ...overrides,
  };
}

describe("createResilientStore", () => {
  it("uses the primary store when it works", async () => {
    const primary = fakeStore();
    const fallback = fakeStore();
    const store = createResilientStore(primary, fallback, memoryQueue());
    await store.submit(submission);
    expect(primary.submit).toHaveBeenCalled();
    expect(fallback.submit).not.toHaveBeenCalled();
    expect(store.online).toBe(true);
    expect(store.mode).toBe("server");
  });

  it("falls back when the primary fails and reports offline", async () => {
    const primary = fakeStore({ top: vi.fn().mockRejectedValue(new Error("down")) });
    const fallback = fakeStore();
    const store = createResilientStore(primary, fallback, memoryQueue());
    await store.top("today", 5);
    expect(fallback.top).toHaveBeenCalled();
    expect(store.online).toBe(false);
  });

  it("returns to the primary once it recovers", async () => {
    const top = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue([]);
    const primary = fakeStore({ top });
    const store = createResilientStore(primary, fakeStore(), memoryQueue());
    await store.top("today", 5);
    expect(store.online).toBe(false);
    await store.top("today", 5);
    expect(store.online).toBe(true);
  });

  it("does not fall back when the server rejected the run as implausible", async () => {
    const rejection = Object.assign(new Error("hits exceed clicks"), { rejected: true });
    const primary = fakeStore({ submit: vi.fn().mockRejectedValue(rejection) });
    const fallback = fakeStore();
    const store = createResilientStore(primary, fallback, memoryQueue());
    await expect(store.submit(submission)).rejects.toThrow(/hits/);
    expect(fallback.submit).not.toHaveBeenCalled();
  });

  it("queues a submission saved offline", async () => {
    const queue = memoryQueue();
    const primary = fakeStore({ submit: vi.fn().mockRejectedValue(down()) });
    const store = createResilientStore(primary, fakeStore(), queue);
    await store.submit(sub("AAA"));
    expect(queue.size).toBe(1);
  });

  it("resends queued submissions in order once the server answers", async () => {
    const queue = memoryQueue();
    const submit = vi
      .fn()
      .mockRejectedValueOnce(down())
      .mockRejectedValueOnce(down())
      .mockResolvedValue({ entry: { id: "x" }, percentile: { today: 1, allTime: 1 } });
    const store = createResilientStore(fakeStore({ submit }), fakeStore(), queue);
    await store.submit(sub("AAA"));
    await store.submit(sub("BBB"));
    await store.top("today", 5);
    await store.flushed();
    expect(submit.mock.calls.slice(2).map(([s]) => s.initials)).toEqual(["AAA", "BBB"]);
    expect(queue.size).toBe(0);
  });

  it("keeps the queue when the server is still down", async () => {
    const queue = memoryQueue();
    const primary = fakeStore({
      submit: vi.fn().mockRejectedValue(down()),
      top: vi.fn().mockRejectedValue(down()),
    });
    const store = createResilientStore(primary, fakeStore(), queue);
    await store.submit(sub("AAA"));
    await store.top("today", 5);
    await store.flushed();
    expect(queue.size).toBe(1);
  });

  it("drops a queued submission the server rejects and continues", async () => {
    const queue = memoryQueue();
    queue.add(sub("BAD"));
    queue.add(sub("OK"));
    const submit = vi
      .fn()
      .mockRejectedValueOnce(rejected())
      .mockResolvedValue({ entry: { id: "x" }, percentile: { today: 1, allTime: 1 } });
    const store = createResilientStore(fakeStore({ submit }), fakeStore(), queue);
    await store.top("today", 5);
    await store.flushed();
    expect(submit.mock.calls.map(([s]) => s.initials)).toEqual(["BAD", "OK"]);
    expect(queue.size).toBe(0);
  });

  it("sends queued submissions before a new one", async () => {
    const queue = memoryQueue();
    queue.add(sub("OLD"));
    const submit = vi.fn().mockResolvedValue({ entry: { id: "x" }, percentile: { today: 1, allTime: 1 } });
    const store = createResilientStore(fakeStore({ submit }), fakeStore(), queue);
    await store.submit(sub("NEW"));
    expect(submit.mock.calls.map(([s]) => s.initials)).toEqual(["OLD", "NEW"]);
  });
});
