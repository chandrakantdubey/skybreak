export type Phase =
  | "ATTRACT"
  | "WARMUP"
  | "FLICK"
  | "TRACK"
  | "REACT"
  | "RESULTS"
  | "INITIALS"
  | "BOARD";

export type Event = "START" | "DONE" | "RESET";

export type IdleTimeouts = Partial<Record<Phase, number>>;

export interface MachineOptions {
  timeouts: IdleTimeouts;
  now: number;
  onChange?: (next: Phase, previous: Phase) => void;
}

export interface Machine {
  readonly state: Phase;
  dispatch(event: Event, now: number): void;
  input(now: number): void;
  tick(now: number): void;
  remainingMs(now: number): number | undefined;
}

const NEXT: Record<Phase, Phase> = {
  ATTRACT: "ATTRACT",
  WARMUP: "FLICK",
  FLICK: "TRACK",
  TRACK: "REACT",
  REACT: "RESULTS",
  RESULTS: "INITIALS",
  INITIALS: "BOARD",
  BOARD: "ATTRACT",
};

export function createMachine(options: MachineOptions): Machine {
  let state: Phase = "ATTRACT";
  let lastInputAt = options.now;

  const enter = (next: Phase, now: number): void => {
    if (next === state) return;
    const previous = state;
    state = next;
    lastInputAt = now;
    options.onChange?.(next, previous);
  };

  return {
    get state() {
      return state;
    },
    dispatch(event, now) {
      if (event === "RESET") return enter("ATTRACT", now);
      if (event === "START") return state === "ATTRACT" ? enter("WARMUP", now) : undefined;
      if (state !== "ATTRACT") enter(NEXT[state], now);
    },
    input(now) {
      lastInputAt = now;
    },
    tick(now) {
      const timeout = options.timeouts[state];
      if (timeout !== undefined && now - lastInputAt >= timeout) enter("ATTRACT", now);
    },
    remainingMs(now) {
      const timeout = options.timeouts[state];
      return timeout === undefined ? undefined : Math.max(0, timeout - (now - lastInputAt));
    },
  };
}
