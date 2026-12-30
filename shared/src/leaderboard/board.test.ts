import { describe, expect, it } from "vitest";
import { dayKey, percentile, topEntries, type ScoreEntry } from "./board";

const entry = (id: string, total: number, day = "2026-01-01"): ScoreEntry => ({
  id,
  initials: "AAA",
  day,
  at: `${day}T10:00:00.000Z`,
  score: { flick: 0, track: 0, react: 0, total },
  rank: "Mist",
});

describe("topEntries", () => {
  it("sorts by total descending and limits", () => {
    const list = [entry("a", 100), entry("b", 300), entry("c", 200)];
    expect(topEntries(list, 2).map((e) => e.id)).toEqual(["b", "c"]);
  });

  it("breaks ties by earlier submission", () => {
    const first = { ...entry("first", 100), at: "2026-01-01T09:00:00.000Z" };
    const second = { ...entry("second", 100), at: "2026-01-01T10:00:00.000Z" };
    expect(topEntries([second, first], 2).map((e) => e.id)).toEqual(["first", "second"]);
  });

  it("does not mutate the input", () => {
    const list = [entry("a", 1), entry("b", 2)];
    topEntries(list, 2);
    expect(list.map((e) => e.id)).toEqual(["a", "b"]);
  });
});

describe("percentile", () => {
  it("is the share of entries scoring strictly lower", () => {
    const list = [10, 20, 30, 40].map((t) => entry(String(t), t));
    expect(percentile(30, list)).toBe(50);
  });

  it("is 100 for a score above everyone and 0 for the lowest", () => {
    const list = [10, 20].map((t) => entry(String(t), t));
    expect(percentile(50, list)).toBe(100);
    expect(percentile(5, list)).toBe(0);
  });

  it("is 100 when the board is empty", () => {
    expect(percentile(10, [])).toBe(100);
  });
});

describe("dayKey", () => {
  it("formats the local date as YYYY-MM-DD", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});
