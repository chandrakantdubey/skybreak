import { tmpdir } from "node:os";
import { join } from "node:path";

const DEFAULT_BROWSERS = [
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

export interface BrowserWindow {
  name: "game" | "board";
  args: string[];
}

export function browserCandidates(override: string | undefined): string[] {
  return override ? [override, ...DEFAULT_BROWSERS] : DEFAULT_BROWSERS;
}

export function findBrowser(candidates: readonly string[], exists: (path: string) => boolean): string | undefined {
  return candidates.find(exists);
}

export function windowsFor(url: string, options: { board: boolean; boardX: number }): BrowserWindow[] {
  const common = (name: string): string[] => [
    `--user-data-dir=${join(tmpdir(), `skybreak-${name}`)}`,
    "--no-first-run",
    "--disable-infobars",
  ];
  const windows: BrowserWindow[] = [
    {
      name: "game",
      args: [...common("game"), `--app=${url}`, "--kiosk", "--autoplay-policy=no-user-gesture-required"],
    },
  ];
  if (options.board) {
    windows.push({
      name: "board",
      args: [...common("board"), `--app=${url}/board`, `--window-position=${options.boardX},0`, "--start-fullscreen"],
    });
  }
  return windows;
}
