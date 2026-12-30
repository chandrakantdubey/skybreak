import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { botRuns, botState, launchBrowser, openGame, startServer, waitForRuns } from "./lib/harness";

const PORT = Number(process.env.E2E_PORT ?? 18080);
const TIME_SCALE = Number(process.env.TIME_SCALE ?? 5);

async function report(page: Page | undefined, dir: string, error: unknown): Promise<void> {
  console.error(`e2e failed: ${error instanceof Error ? error.message : String(error)}`);
  if (!page) return;
  const shot = join(dir, "..", `skybreak-e2e-failure-${Date.now()}.png`);
  const state = await botState(page).catch(() => "unknown");
  const runs = await botRuns(page).catch(() => -1);
  await page.screenshot({ path: shot }).catch(() => undefined);
  console.error(`state: ${state}, bot runs: ${runs}, screenshot: ${shot}`);
}

const dir = await mkdtemp(join(tmpdir(), "skybreak-e2e-"));
const server = await startServer(PORT, dir);
const browser = await launchBrowser();
let page: Page | undefined;
let failed = false;

try {
  page = await openGame(browser, server.url, `timescale=${TIME_SCALE}`);
  await waitForRuns(page, 1, 120000);

  const { entries } = (await (await fetch(`${server.url}/api/scores?scope=today`)).json()) as {
    entries: Array<{ initials: string; score: { total: number } }>;
  };
  if (entries.length !== 1) throw new Error(`expected 1 stored score, found ${entries.length}`);

  const board = await browser.newPage();
  await board.goto(`${server.url}/board`);
  await board.waitForSelector("li", { timeout: 5000 });
  const rows = await board.locator("li").count();
  if (rows !== 1) throw new Error(`board shows ${rows} rows`);

  console.log(`e2e passed: ${entries[0]?.initials} scored ${entries[0]?.score.total}`);
} catch (error) {
  failed = true;
  await report(page, dir, error);
} finally {
  await browser.close();
  await server.kill();
  await rm(dir, { recursive: true, force: true });
}

process.exit(failed ? 1 : 0);
