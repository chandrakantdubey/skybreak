import { describe, expect, it } from "vitest";
import { browserCandidates, findBrowser, windowsFor } from "./kiosk";

describe("findBrowser", () => {
  it("returns the first candidate that exists", () => {
    const exists = (path: string) => path === "/b";
    expect(findBrowser(["/a", "/b", "/c"], exists)).toBe("/b");
  });

  it("returns undefined when none exist", () => {
    expect(findBrowser(["/a"], () => false)).toBeUndefined();
  });

  it("puts CHROME_PATH first when set", () => {
    expect(browserCandidates("/custom")[0]).toBe("/custom");
    expect(browserCandidates(undefined)).not.toContain(undefined);
  });
});

describe("windowsFor", () => {
  const url = "http://127.0.0.1:8080";

  it("opens only the game in kiosk mode by default", () => {
    const windows = windowsFor(url, { board: false, boardX: 1920 });
    expect(windows).toHaveLength(1);
    expect(windows[0]!.args).toContain(`--app=${url}`);
    expect(windows[0]!.args).toContain("--kiosk");
  });

  it("adds a fullscreen board window on the second screen", () => {
    const windows = windowsFor(url, { board: true, boardX: 2560 });
    const board = windows.find((w) => w.name === "board")!;
    expect(board.args).toContain(`--app=${url}/board`);
    expect(board.args).toContain("--window-position=2560,0");
    expect(board.args).toContain("--start-fullscreen");
  });

  it("gives each window its own profile so both can be fullscreen", () => {
    const windows = windowsFor(url, { board: true, boardX: 1920 });
    const profiles = windows.map((w) => w.args.find((a) => a.startsWith("--user-data-dir=")));
    expect(new Set(profiles).size).toBe(2);
  });
});
