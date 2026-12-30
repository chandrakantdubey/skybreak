import { appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ScoreEntry } from "@skybreak/shared";
import { openScoreLog } from "./scoreLog";

const entry = (id: string, total = 100, day = "2026-01-01"): ScoreEntry => ({
  id,
  initials: "AAA",
  day,
  at: `${day}T10:00:00.000Z`,
  score: { flick: 0, track: 0, react: 0, total },
  rank: "Mist",
});

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "skybreak-log-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("scoreLog", () => {
  it("starts empty", async () => {
    const log = await openScoreLog(dir);
    expect(log.entries()).toEqual([]);
    await log.close();
  });

  it("reloads appended entries after a restart", async () => {
    const first = await openScoreLog(dir);
    await first.addScore(entry("a"));
    await first.addScore(entry("b"));
    await first.close();

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["a", "b"]);
    await second.close();
  });

  it("reloads from the log alone when the snapshot is missing", async () => {
    const first = await openScoreLog(dir);
    await first.addScore(entry("a"));
    await first.close();
    await rm(join(dir, "snapshot.json"));

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["a"]);
    await second.close();
  });

  it("ignores a corrupt snapshot", async () => {
    const first = await openScoreLog(dir);
    await first.addScore(entry("a"));
    await first.close();
    await writeFile(join(dir, "snapshot.json"), "{not json");

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["a"]);
    await second.close();
  });

  it("drops a torn last line and keeps appending cleanly", async () => {
    const first = await openScoreLog(dir);
    await first.addScore(entry("a"));
    await first.close();
    await appendFile(join(dir, "scores.ndjson"), '{"t":"score","entry":{"id":"torn"');

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["a"]);
    await second.addScore(entry("b"));
    await second.close();

    const third = await openScoreLog(dir);
    expect(third.entries().map((e) => e.id)).toEqual(["a", "b"]);
    await third.close();
    const lines = (await readFile(join(dir, "scores.ndjson"), "utf8")).trim().split("\n");
    expect(lines).toHaveLength(2);
  });

  it("replays entries written after the snapshot", async () => {
    const first = await openScoreLog(dir, { snapshotEvery: 1 });
    await first.addScore(entry("a"));
    await first.addScore(entry("b"));
    await first.addScore(entry("c"));
    const snapshot = JSON.parse(await readFile(join(dir, "snapshot.json"), "utf8"));
    await appendFile(
      join(dir, "scores.ndjson"),
      JSON.stringify({ t: "score", entry: entry("d") }) + "\n",
    );
    expect(snapshot.entries.length).toBeGreaterThan(0);
    await first.close();

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["a", "b", "c", "d"]);
    await second.close();
  });

  it("removes only the requested day on reset and survives restart", async () => {
    const first = await openScoreLog(dir);
    await first.addScore(entry("old", 100, "2026-01-01"));
    await first.addScore(entry("today", 100, "2026-01-02"));
    await first.resetDay("2026-01-02", "2026-01-02T12:00:00.000Z");
    expect(first.entries().map((e) => e.id)).toEqual(["old"]);
    await first.close();

    const second = await openScoreLog(dir);
    expect(second.entries().map((e) => e.id)).toEqual(["old"]);
    await second.close();
  });

  it("handles 1000 sequential and concurrent appends", async () => {
    const log = await openScoreLog(dir);
    await Promise.all(Array.from({ length: 1000 }, (_, i) => log.addScore(entry(`e${i}`))));
    expect(log.entries()).toHaveLength(1000);
    await log.close();

    const reopened = await openScoreLog(dir);
    expect(reopened.entries()).toHaveLength(1000);
    await reopened.close();
  });
});
