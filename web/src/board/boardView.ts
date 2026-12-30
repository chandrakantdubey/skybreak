import type { ScoreEntry } from "@skybreak/shared";

export function renderBoard(root: HTMLElement, entries: readonly ScoreEntry[]): void {
  root.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No scores yet today";
    root.append(empty);
    return;
  }
  const list = document.createElement("ol");
  for (const entry of entries) {
    const row = document.createElement("li");
    for (const [className, text] of [
      ["initials", entry.initials],
      ["total", String(entry.score.total)],
      ["rank", entry.rank],
    ] as const) {
      const cell = document.createElement("span");
      cell.className = className;
      cell.textContent = text;
      row.append(cell);
    }
    list.append(row);
  }
  root.append(list);
}

export interface WatchOptions {
  load: () => Promise<ScoreEntry[]>;
  render: (entries: ScoreEntry[]) => void;
  eventSource?: typeof EventSource;
  pollMs?: number;
}

export function watchBoard(options: WatchOptions): { stop(): void } {
  const Source = options.eventSource ?? EventSource;
  const refresh = (): void => {
    options.load().then(options.render, () => undefined);
  };
  const source = new Source("/api/events");
  source.addEventListener("score", refresh);
  source.addEventListener("reset", refresh);
  source.addEventListener("ready", refresh);
  const timer = setInterval(refresh, options.pollMs ?? 10000);
  refresh();
  return {
    stop() {
      source.close();
      clearInterval(timer);
    },
  };
}
