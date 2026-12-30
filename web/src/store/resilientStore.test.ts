import { describe, expect, it, vi } from "vitest";
import type { Submission } from "@skybreak/shared";
import { createResilientStore } from "./resilientStore";
import type { LeaderboardStore } from "./types";

const submission = {} as Submission;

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
    const store = createResilientStore(primary, fallback);
    await store.submit(submission);
    expect(primary.submit).toHaveBeenCalled();
    expect(fallback.submit).not.toHaveBeenCalled();
    expect(store.online).toBe(true);
  });

  it("falls back when the primary fails and reports offline", async () => {
    const primary = fakeStore({ top: vi.fn().mockRejectedValue(new Error("down")) });
    const fallback = fakeStore();
    const store = createResilientStore(primary, fallback);
    await store.top("today", 5);
    expect(fallback.top).toHaveBeenCalled();
    expect(store.online).toBe(false);
  });

  it("returns to the primary once it recovers", async () => {
    const top = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue([]);
    const primary = fakeStore({ top });
    const store = createResilientStore(primary, fakeStore());
    await store.top("today", 5);
    expect(store.online).toBe(false);
    await store.top("today", 5);
    expect(store.online).toBe(true);
  });

  it("does not fall back when the server rejected the run as implausible", async () => {
    const rejection = Object.assign(new Error("hits exceed clicks"), { rejected: true });
    const primary = fakeStore({ submit: vi.fn().mockRejectedValue(rejection) });
    const fallback = fakeStore();
    const store = createResilientStore(primary, fallback);
    await expect(store.submit(submission)).rejects.toThrow(/hits/);
    expect(fallback.submit).not.toHaveBeenCalled();
  });
});
