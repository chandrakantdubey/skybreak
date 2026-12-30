export interface Stepper {
  run(frameMs: number, timeScale: number, tick: (dtMs: number) => void, finished: () => boolean): void;
}

export function createStepper(maxStepMs: number): Stepper {
  return {
    run(frameMs, timeScale, tick, finished) {
      if (timeScale === 1) {
        if (!finished()) tick(Math.min(frameMs, maxStepMs));
        return;
      }
      for (let left = frameMs * timeScale; left > 0 && !finished(); left -= maxStepMs) {
        tick(Math.min(left, maxStepMs));
      }
    },
  };
}
