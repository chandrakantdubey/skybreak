import { createRng, type ReactStats } from "@skybreak/shared";

export interface ReactConfig {
  delayMs: { min: number; max: number };
  goWindowMs: number;
  lockoutMs: number;
  anticipationMs: number;
  durationMs: number;
}

export type ReactPhase = "wait" | "go" | "lockout";

export interface ReactGame {
  readonly phase: ReactPhase;
  readonly done: boolean;
  readonly elapsedMs: number;
  readonly stats: ReactStats;
  update(dtMs: number): void;
  click(): void;
}

export function createReactGame(seed: number, config: ReactConfig): ReactGame {
  const rng = createRng(seed);
  let phase: ReactPhase = "wait";
  let phaseMs = 0;
  let elapsedMs = 0;
  let delayMs = rng.range(config.delayMs.min, config.delayMs.max);
  const reactionTimesMs: number[] = [];
  let falseStarts = 0;

  const toWait = (): void => {
    phase = "wait";
    phaseMs = 0;
    delayMs = rng.range(config.delayMs.min, config.delayMs.max);
  };

  const toLockout = (): void => {
    phase = "lockout";
    phaseMs = 0;
  };

  return {
    get phase() {
      return phase;
    },
    get done() {
      return elapsedMs >= config.durationMs;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get stats() {
      return { reactionTimesMs: [...reactionTimesMs], falseStarts };
    },
    update(dtMs) {
      elapsedMs += dtMs;
      phaseMs += dtMs;
      if (phase === "wait" && phaseMs >= delayMs) {
        phase = "go";
        phaseMs = 0;
      } else if (phase === "go" && phaseMs >= config.goWindowMs) {
        toWait();
      } else if (phase === "lockout" && phaseMs >= config.lockoutMs) {
        toWait();
      }
    },
    click() {
      if (elapsedMs >= config.durationMs || phase === "lockout") return;
      if (phase === "wait" || phaseMs < config.anticipationMs) {
        falseStarts += 1;
        toLockout();
        return;
      }
      reactionTimesMs.push(phaseMs);
      toWait();
    },
  };
}
