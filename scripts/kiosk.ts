import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 8080);
const url = `http://127.0.0.1:${port}`;
const withBoard = process.argv.includes("--board");

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

const browserPath = CANDIDATES.find((path) => path && existsSync(path));
if (!browserPath) {
  console.error("No Chrome or Chromium found. Set CHROME_PATH.");
  process.exit(1);
}

if (!existsSync(fileURLToPath(new URL("../web/dist/index.html", import.meta.url)))) {
  const build = spawnSync("npm", ["run", "build", "-w", "web"], { cwd: root, stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

const server = spawn(process.execPath, ["--import", "tsx", "server/src/main.ts"], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: "inherit",
});

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(`${url}/api/health`)).ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("server did not start");
}

const children: ChildProcess[] = [server];
const stop = (): void => {
  for (const child of children) child.kill("SIGTERM");
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

await waitForServer();

const launch = (args: string[], profile: string): ChildProcess => {
  const child = spawn(
    browserPath,
    [`--user-data-dir=/tmp/skybreak-${profile}`, "--no-first-run", "--disable-infobars", ...args],
    { stdio: "ignore" },
  );
  children.push(child);
  return child;
};

if (withBoard) launch([`--app=${url}/board`, "--window-position=1920,0", "--start-fullscreen"], "board");
const game = launch([`--app=${url}`, "--kiosk", "--autoplay-policy=no-user-gesture-required"], "game");
game.on("exit", () => {
  stop();
  process.exit(0);
});
