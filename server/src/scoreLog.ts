import { open, readFile, rename, truncate, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ScoreEntry } from "@skybreak/shared";

type LogRecord =
  | { t: "score"; entry: ScoreEntry }
  | { t: "reset"; day: string; at: string };

interface Snapshot {
  offset: number;
  entries: ScoreEntry[];
}

export interface ScoreLog {
  entries(): readonly ScoreEntry[];
  addScore(entry: ScoreEntry): Promise<void>;
  resetDay(day: string, at: string): Promise<void>;
  close(): Promise<void>;
}

export interface ScoreLogOptions {
  snapshotEvery?: number;
}

const LOG_FILE = "scores.ndjson";
const SNAPSHOT_FILE = "snapshot.json";

function apply(entries: ScoreEntry[], record: LogRecord): ScoreEntry[] {
  if (record.t === "score") return [...entries, record.entry];
  return entries.filter((entry) => entry.day !== record.day);
}

function parseRecord(line: string): LogRecord | undefined {
  try {
    const value = JSON.parse(line) as LogRecord;
    if (value.t === "score" && value.entry) return value;
    if (value.t === "reset" && typeof value.day === "string") return value;
  } catch {
    return undefined;
  }
  return undefined;
}

async function readSnapshot(path: string, logSize: number): Promise<Snapshot> {
  try {
    const snapshot = JSON.parse(await readFile(path, "utf8")) as Snapshot;
    if (Array.isArray(snapshot.entries) && Number.isInteger(snapshot.offset)) {
      if (snapshot.offset >= 0 && snapshot.offset <= logSize) return snapshot;
    }
  } catch {
    return { offset: 0, entries: [] };
  }
  return { offset: 0, entries: [] };
}

async function readFileOrEmpty(path: string): Promise<Buffer> {
  try {
    return await readFile(path);
  } catch {
    return Buffer.alloc(0);
  }
}

export async function openScoreLog(dir: string, options: ScoreLogOptions = {}): Promise<ScoreLog> {
  const logPath = join(dir, LOG_FILE);
  const snapshotPath = join(dir, SNAPSHOT_FILE);
  const snapshotEvery = options.snapshotEvery ?? 50;

  let raw = await readFileOrEmpty(logPath);
  const lastNewline = raw.lastIndexOf(0x0a);
  const completeSize = lastNewline + 1;
  if (completeSize < raw.length) {
    await truncate(logPath, completeSize);
    raw = raw.subarray(0, completeSize);
  }

  const snapshot = await readSnapshot(snapshotPath, raw.length);
  let entries = snapshot.entries;
  const tail = raw.subarray(snapshot.offset).toString("utf8");
  for (const line of tail.split("\n")) {
    if (line === "") continue;
    const record = parseRecord(line);
    if (record) entries = apply(entries, record);
  }

  let size = raw.length;
  let sinceSnapshot = 0;
  const handle = await open(logPath, "a");
  let queue: Promise<unknown> = Promise.resolve();

  const writeSnapshot = async (): Promise<void> => {
    const temp = `${snapshotPath}.tmp`;
    await writeFile(temp, JSON.stringify({ offset: size, entries } satisfies Snapshot));
    await rename(temp, snapshotPath);
    sinceSnapshot = 0;
  };

  const append = (record: LogRecord): Promise<void> => {
    const task = queue.then(async () => {
      const line = JSON.stringify(record) + "\n";
      await handle.write(line);
      await handle.datasync();
      size += Buffer.byteLength(line);
      entries = apply(entries, record);
      sinceSnapshot += 1;
      if (sinceSnapshot >= snapshotEvery) await writeSnapshot();
    });
    queue = task.catch(() => undefined);
    return task;
  };

  return {
    entries: () => entries,
    addScore: (entry) => append({ t: "score", entry }),
    resetDay: (day, at) => append({ t: "reset", day, at }),
    async close() {
      await queue;
      await writeSnapshot();
      await handle.close();
    },
  };
}
