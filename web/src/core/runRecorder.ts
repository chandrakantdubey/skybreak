import type { FlickStats, ReactStats, TrackStats } from "@skybreak/shared";
import { summarizeRun, type RunSummary } from "./results";

export interface PhaseSeeds {
  flick: number;
  track: number;
  react: number;
}

export interface RunRecorder {
  begin(seed: number): PhaseSeeds;
  setFlick(stats: FlickStats): void;
  setTrack(stats: TrackStats): void;
  setReact(stats: ReactStats): void;
  summary(): RunSummary | undefined;
  reset(): void;
}

export function createRunRecorder(): RunRecorder {
  let flick: FlickStats | undefined;
  let track: TrackStats | undefined;
  let react: ReactStats | undefined;

  const reset = (): void => {
    flick = undefined;
    track = undefined;
    react = undefined;
  };

  return {
    begin(seed) {
      reset();
      return { flick: seed, track: seed + 1, react: seed + 2 };
    },
    setFlick: (stats) => void (flick = stats),
    setTrack: (stats) => void (track = stats),
    setReact: (stats) => void (react = stats),
    summary() {
      if (!flick || !track || !react) return undefined;
      return summarizeRun({ flick, track, react });
    },
    reset,
  };
}
