import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { botRuns, launchBrowser, openGame, startServer, waitForRuns, type ServerHandle } from "./lib/harness";

const RUNS = Number(process.env.RUNS ?? 50);
const TIME_SCALE = Number(process.env.TIME_SCALE ?? 20);
const PORT = Number(process.env.SOAK_PORT ?? 18081);
const HEAP_BUDGET_MB = 50;
const SAMPLE_EVERY = 10;

const rssMb = (pid: number): number => {
  const status = readFileSync(`/proc/${pid}/status`, "utf8");
  const kb = Number(/VmRSS:\s+(\d+)/.exec(status)?.[1] ?? 0);
  return Math.round(kb / 1024);
};

async function heapMb(page: Page): Promise<number> {
  return page.evaluate(() => {
    const w = window as never as { gc?: () => void };
    w.gc?.();
    const memory = (performance as never as { memory: { usedJSHeapSize: number } }).memory;
    return memory.usedJSHeapSize / 1024 / 1024;
  });
}

const dir = await mkdtemp(join(tmpdir(), "skybreak-soak-"));
let server: ServerHandle = await startServer(PORT, dir);
const browser = await launchBrowser();

try {
  const page = await openGame(browser, server.url, `timescale=${TIME_SCALE}`);
  const samples: number[] = [];
  let restarted = false;

  for (let run = 1; run <= RUNS; run++) {
    await waitForRuns(page, run, 180000);
    if (run % SAMPLE_EVERY === 0) {
      const heap = await heapMb(page);
      samples.push(heap);
      console.log(`run ${run}: browser heap ${heap.toFixed(1)} MB, server rss ${rssMb(server.pid)} MB`);
    }
    if (!restarted && run >= RUNS / 2) {
      restarted = true;
      await server.kill("SIGKILL");
      server = await startServer(PORT, dir);
      console.log(`run ${run}: server killed with SIGKILL and restarted`);
    }
  }

  const completed = await botRuns(page);
  const { entries } = (await (await fetch(`${server.url}/api/scores?scope=all&limit=100`)).json()) as {
    entries: unknown[];
  };
  const growth = samples.length > 1 ? (samples.at(-1) as number) - (samples[0] as number) : 0;
  console.log(`runs completed: ${completed}, scores on server: ${entries.length}, heap growth: ${growth.toFixed(1)} MB`);
  if (entries.length < Math.min(completed, 100)) {
    throw new Error(`${completed} runs completed but only ${entries.length} scores were stored`);
  }
  if (growth > HEAP_BUDGET_MB) throw new Error(`heap grew ${growth.toFixed(1)} MB, budget ${HEAP_BUDGET_MB}`);
  console.log("soak passed");
} finally {
  await browser.close();
  await server.kill();
  await rm(dir, { recursive: true, force: true });
}
