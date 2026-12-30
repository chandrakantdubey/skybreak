import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { browserCandidates, findBrowser, windowsFor } from "./lib/kiosk";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 8080);
const url = `http://127.0.0.1:${port}`;

const browserPath = findBrowser(browserCandidates(process.env.CHROME_PATH), existsSync);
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

const children: ChildProcess[] = [server];
const stop = (): void => {
  for (const child of children) child.kill("SIGTERM");
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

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

await waitForServer();

const windows = windowsFor(url, {
  board: process.argv.includes("--board"),
  boardX: Number(process.env.BOARD_X ?? 1920),
});

for (const window of windows) {
  const child = spawn(browserPath, window.args, { stdio: "ignore" });
  children.push(child);
  if (window.name === "game") {
    child.on("exit", () => {
      stop();
      process.exit(0);
    });
  }
}
