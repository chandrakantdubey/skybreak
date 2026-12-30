import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { openScoreLog } from "./scoreLog";

const writer = fileURLToPath(new URL("../test/writer.ts", import.meta.url));

async function killWriterMidWrite(dir: string, runMs: number): Promise<void> {
  const child = spawn(process.execPath, ["--import", "tsx", writer, dir], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise<void>((resolve) => child.stdout.once("data", () => resolve()));
  await new Promise((resolve) => setTimeout(resolve, runMs));
  child.kill("SIGKILL");
  await new Promise((resolve) => child.once("exit", resolve));
}

describe("crash recovery", () => {
  it("recovers a consistent board after repeated kill -9 during writes", async () => {
    const dir = await mkdtemp(join(tmpdir(), "skybreak-crash-"));
    try {
      let previous = 0;
      for (const runMs of [150, 80, 220]) {
        await killWriterMidWrite(dir, runMs);
        const log = await openScoreLog(dir);
        const ids = log.entries().map((e) => e.id);
        expect(ids.length).toBeGreaterThanOrEqual(previous);
        expect(new Set(ids).size).toBe(ids.length);
        previous = ids.length;
        await log.close();
      }
      expect(previous).toBeGreaterThan(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 30000);
});
