import type { Phase } from "@skybreak/shared";
import type { AppContext } from "./context";

export const SCENE_FOR: Record<Phase, string> = {
  ATTRACT: "Attract",
  WARMUP: "Warmup",
  FLICK: "Flick",
  TRACK: "Track",
  REACT: "React",
  RESULTS: "Results",
  INITIALS: "Initials",
  BOARD: "Board",
};

export interface SceneControl {
  stopAll(): void;
  start(key: string): void;
}

export interface DirectorOptions {
  ctx: Pick<AppContext, "recorder" | "runSeeds" | "lastResult">;
  scenes: SceneControl;
  seed: () => number;
}

export function createDirector(options: DirectorOptions): { onChange(next: Phase, previous: Phase): void } {
  return {
    onChange(next, previous) {
      const { ctx } = options;
      if (next === "WARMUP" && previous === "ATTRACT") {
        ctx.runSeeds = ctx.recorder.begin(options.seed());
      }
      if (next === "ATTRACT") {
        ctx.recorder.reset();
        ctx.runSeeds = undefined;
        ctx.lastResult = undefined;
      }
      options.scenes.stopAll();
      options.scenes.start(SCENE_FOR[next]);
    },
  };
}
