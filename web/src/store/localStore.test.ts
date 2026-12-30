import { beforeEach, describe, expect, it } from "vitest";
import type { Submission } from "@skybreak/shared";
import { createLocalStore } from "./localStore";

const submission = (initials: string, onTargetMs = 15000): Submission => ({
  initials,
  stats: {
    flick: { spawned: 20, hits: 20, clicks: 20, hitTimesMs: Array(20).fill(250) },
    track: { onTargetMs, totalMs: 30000 },
    react: { reactionTimesMs: [200], falseStarts: 0 },
  },
});

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

let storage: ReturnType<typeof memoryStorage>;
let clock: Date;
let counter: number;

const make = () =>
  createLocalStore({ storage, now: () => clock, makeId: () => `id-${counter++}` });

beforeEach(() => {
  storage = memoryStorage();
  clock = new Date(2026, 4, 10, 12);
  counter = 0;
});

describe("createLocalStore", () => {
  it("stores a submission with a computed score", async () => {
    const result = await make().submit(submission("AAA"));
    expect(result.entry.score.total).toBe(2500);
    expect(result.entry.id).toBe("id-0");
  });

  it("persists across instances", async () => {
    await make().submit(submission("AAA"));
    const entries = await make().top("all", 10);
    expect(entries.map((e) => e.initials)).toEqual(["AAA"]);
  });

  it("sorts the board and limits it", async () => {
    const store = make();
    await store.submit(submission("LOW", 0));
    await store.submit(submission("HIG", 30000));
    expect((await store.top("all", 1)).map((e) => e.initials)).toEqual(["HIG"]);
  });

  it("scopes today by calendar day", async () => {
    const store = make();
    await store.submit(submission("OLD"));
    clock = new Date(2026, 4, 11, 12);
    await store.submit(submission("NEW"));
    expect((await store.top("today", 10)).map((e) => e.initials)).toEqual(["NEW"]);
    expect(await store.top("all", 10)).toHaveLength(2);
  });

  it("computes percentiles before a submission is stored", async () => {
    const store = make();
    await store.submit(submission("AAA", 0));
    expect(await store.percentile(2100)).toEqual({ today: 100, allTime: 100 });
    expect((await store.submit(submission("BBB"))).percentile).toEqual({ today: 100, allTime: 100 });
  });

  it("rejects implausible runs", async () => {
    const cheat = submission("AAA");
    cheat.stats.flick.hits = 99;
    await expect(make().submit(cheat)).rejects.toThrow(/hits/);
  });

  it("recovers from corrupt storage", async () => {
    storage.setItem("skybreak.scores", "{broken");
    expect(await make().top("all", 10)).toEqual([]);
  });
});
