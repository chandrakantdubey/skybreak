import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ScoreEntry } from "@skybreak/shared";
import { renderBoard, watchBoard } from "./boardView";

const entry = (id: string, initials: string, total: number): ScoreEntry => ({
  id,
  initials,
  day: "2026-05-10",
  at: "2026-05-10T10:00:00.000Z",
  score: { flick: 0, track: 0, react: 0, total },
  rank: "Cirrus",
});

beforeEach(() => {
  document.body.innerHTML = "<main id='root'></main>";
});

describe("renderBoard", () => {
  it("renders a row per entry in order", () => {
    const root = document.getElementById("root")!;
    renderBoard(root, [entry("1", "AAA", 900), entry("2", "BBB", 800)]);
    const rows = [...root.querySelectorAll("li")].map((li) => li.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("AAA");
    expect(rows[0]).toContain("900");
    expect(rows[1]).toContain("BBB");
  });

  it("shows an empty message", () => {
    const root = document.getElementById("root")!;
    renderBoard(root, []);
    expect(root.textContent).toContain("No scores yet");
  });

  it("does not interpret entry text as markup", () => {
    const root = document.getElementById("root")!;
    renderBoard(root, [entry("1", "<b>", 1)]);
    expect(root.querySelector("b")).toBeNull();
  });
});

class FakeEventSource {
  static last: FakeEventSource;
  listeners = new Map<string, () => void>();
  closed = false;
  constructor(public url: string) {
    FakeEventSource.last = this;
  }
  addEventListener(type: string, handler: () => void) {
    this.listeners.set(type, handler);
  }
  close() {
    this.closed = true;
  }
  emit(type: string) {
    this.listeners.get(type)?.();
  }
}

describe("watchBoard", () => {
  it("loads once, then reloads on score and reset events", async () => {
    const load = vi.fn().mockResolvedValue([]);
    const render = vi.fn();
    watchBoard({ load, render, eventSource: FakeEventSource as never, pollMs: 60000 });
    await vi.waitFor(() => expect(render).toHaveBeenCalledTimes(1));
    FakeEventSource.last.emit("score");
    await vi.waitFor(() => expect(render).toHaveBeenCalledTimes(2));
    FakeEventSource.last.emit("reset");
    await vi.waitFor(() => expect(render).toHaveBeenCalledTimes(3));
    expect(FakeEventSource.last.url).toBe("/api/events");
  });

  it("keeps the last board when a load fails", async () => {
    const load = vi.fn().mockRejectedValue(new Error("down"));
    const render = vi.fn();
    watchBoard({ load, render, eventSource: FakeEventSource as never, pollMs: 60000 });
    await Promise.resolve();
    expect(render).not.toHaveBeenCalled();
  });

  it("closes the stream and stops polling on stop", async () => {
    vi.useFakeTimers();
    const load = vi.fn().mockResolvedValue([]);
    const watcher = watchBoard({ load, render: vi.fn(), eventSource: FakeEventSource as never, pollMs: 1000 });
    await vi.advanceTimersByTimeAsync(0);
    const calls = load.mock.calls.length;
    watcher.stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(FakeEventSource.last.closed).toBe(true);
    expect(load.mock.calls.length).toBe(calls);
    vi.useRealTimers();
  });
});
