import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "playwright-core";
import {
  botBoards,
  injectBot,
  launchBrowser,
  measureFps,
  openGame,
  pendingScores,
  startServer,
  waitForRuns,
  type ServerHandle,
} from "./lib/harness";

const RUNS = Number(process.env.RUNS ?? 50);
const TIME_SCALE = Number(process.env.TIME_SCALE ?? 20);
const PORT = Number(process.env.SOAK_PORT ?? 18081);
const IDLE_MINUTES = Number(process.env.IDLE_MINUTES ?? 0);
const MIN_FPS = Number(process.env.MIN_FPS ?? 0);
const MAX_FPS_DROP = 0.2;
const HEAP_BUDGET_MB = 50;
const SAMPLE_EVERY = 10;
const OUTAGE_MS = Number(process.env.OUTAGE_MS ?? 8000);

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
  const page = await openGame(browser, server.url, `timescale=${TIME_SCALE}`, false);
  if (IDLE_MINUTES > 0) {
    const before = { heap: await heapMb(page), fps: await measureFps(page) };
    console.log(`idling on the attract screen for ${IDLE_MINUTES} min at ${before.fps} fps`);
    await page.waitForTimeout(IDLE_MINUTES * 60000);
    const after = { heap: await heapMb(page), fps: await measureFps(page) };
    console.log(`after idle: heap ${before.heap.toFixed(1)} -> ${after.heap.toFixed(1)} MB, ${before.fps} -> ${after.fps} fps`);
    if (after.fps < before.fps * (1 - MAX_FPS_DROP)) throw new Error(`frame rate dropped from ${before.fps} to ${after.fps} fps while idle`);
    if (after.fps < MIN_FPS) throw new Error(`frame rate ${after.fps} fps is below ${MIN_FPS}`);
    if (after.heap - before.heap > HEAP_BUDGET_MB) throw new Error(`heap grew ${(after.heap - before.heap).toFixed(1)} MB while idle`);
  }
  await injectBot(page);
  const samples: number[] = [];
  let restarted = false;

  for (let run = 1; run <= RUNS; run++) {
    await waitForRuns(page, run, 180000);
    if (run % SAMPLE_EVERY === 0) {
      const heap = await heapMb(page);
      samples.push(heap);
      const fps = await measureFps(page, 2000);
      console.log(`run ${run}: browser heap ${heap.toFixed(1)} MB, ${fps} fps, server rss ${rssMb(server.pid)} MB`);
    }
    if (!restarted && run >= RUNS / 2) {
      restarted = true;
      await server.kill("SIGKILL");
      const outageRuns = await botBoards(page);
      await page.waitForTimeout(OUTAGE_MS);
      server = await startServer(PORT, dir);
      const played = (await botBoards(page)) - outageRuns;
      console.log(`run ${run}: server killed with SIGKILL, down ${OUTAGE_MS / 1000} s, ${played} runs finished while down`);
    }
  }

  await page.evaluate("window.__bot.running = false");
  await page.waitForFunction("window.__skybreak.ctx.machine.state === 'ATTRACT'", undefined, { timeout: 60000 });
  await page.waitForTimeout(1000);
  const completed = await botBoards(page);
  const pending = await pendingScores(page);
  const csv = await (await fetch(`${server.url}/api/admin/export.csv`)).text();
  const stored = csv.trim().split("\n").length - 1;
  const growth = samples.length > 1 ? (samples.at(-1) as number) - (samples[0] as number) : 0;
  const finalFps = await measureFps(page);
  if (finalFps < MIN_FPS) throw new Error(`frame rate ${finalFps} fps is below ${MIN_FPS}`);
  console.log(`runs completed: ${completed}, scores on server: ${stored}, heap growth: ${growth.toFixed(1)} MB`);
  if (pending > 0) throw new Error(`${pending} scores are still waiting to reach the server`);
  if (stored !== completed) throw new Error(`${completed} runs completed but ${stored} scores were stored`);
  if (growth > HEAP_BUDGET_MB) throw new Error(`heap grew ${growth.toFixed(1)} MB, budget ${HEAP_BUDGET_MB}`);
  console.log("soak passed");
} finally {
  await browser.close();
  await server.kill();
  await rm(dir, { recursive: true, force: true });
}
