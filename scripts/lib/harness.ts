import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright-core";

const root = fileURLToPath(new URL("../..", import.meta.url));
export const botPath = fileURLToPath(new URL("./bot.js", import.meta.url));

export interface ServerHandle {
  url: string;
  pid: number;
  kill(signal?: NodeJS.Signals): Promise<void>;
}

async function waitFor(check: () => Promise<boolean>, timeoutMs: number, what: string): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await check()) return;
    } catch (error) {
      if (error instanceof Error && error.message.includes("exited")) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`timed out waiting for ${what}`);
}

export async function startServer(port: number, dataDir: string): Promise<ServerHandle> {
  const child: ChildProcess = spawn(process.execPath, ["--import", "tsx", "server/src/main.ts"], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const url = `http://127.0.0.1:${port}`;
  let exited = false;
  child.once("exit", () => {
    exited = true;
  });
  await waitFor(
    async () => {
      if (exited) throw new Error(`server on port ${port} exited during startup`);
      return (await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1000) })).ok;
    },
    15000,
    "server",
  );
  return {
    url,
    pid: child.pid as number,
    kill: (signal = "SIGTERM") =>
      new Promise((resolve) => {
        child.once("exit", () => resolve());
        child.kill(signal);
      }),
  };
}

export async function launchBrowser(): Promise<Browser> {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium-browser",
    args: ["--ignore-gpu-blocklist", "--use-angle=gl", "--js-flags=--expose-gc", "--autoplay-policy=no-user-gesture-required"],
  });
}

export async function openGame(browser: Browser, url: string, query: string, startBot = true): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (error) => console.error("page error:", error.message));
  await page.goto(`${url}/?debug=1&${query}`);
  await page.waitForFunction(() => Boolean((window as never as { __skybreak?: unknown }).__skybreak));
  await page.waitForTimeout(500);
  if (startBot) await injectBot(page);
  return page;
}

export async function injectBot(page: Page): Promise<void> {
  await page.addScriptTag({ content: readFileSync(botPath, "utf8") });
}

export async function measureFps(page: Page, ms = 5000): Promise<number> {
  const frames = (await page.evaluate(
    `new Promise((resolve) => { let n = 0; const end = performance.now() + ${ms}; const f = (t) => { n++; if (t < end) requestAnimationFrame(f); else resolve(n); }; requestAnimationFrame(f); })`,
  )) as number;
  return Math.round((frames * 1000) / ms);
}

export const botRuns = (page: Page): Promise<number> =>
  page.evaluate(() => (window as never as { __bot: { runs: number } }).__bot.runs);

export const botBoards = (page: Page): Promise<number> =>
  page.evaluate(() => (window as never as { __bot: { boards: number } }).__bot.boards);

export const pendingScores = (page: Page): Promise<number> =>
  page.evaluate(() => (JSON.parse(localStorage.getItem("skybreak.pending") ?? "[]") as unknown[]).length);

export const botState = (page: Page): Promise<string> =>
  page.evaluate(
    () =>
      (window as never as { __skybreak: { ctx: { machine: { state: string } } } }).__skybreak.ctx.machine
        .state,
  );

export async function waitForRuns(page: Page, runs: number, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await botRuns(page)) >= runs && (await botState(page)) === "ATTRACT") return;
    await page.waitForTimeout(250);
  }
  throw new Error(`bot did not finish ${runs} runs in time`);
}
