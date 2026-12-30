export interface FlickStats {
  spawned: number;
  hits: number;
  clicks: number;
  hitTimesMs: readonly number[];
}

export interface TrackStats {
  onTargetMs: number;
  totalMs: number;
}

export interface ReactStats {
  reactionTimesMs: readonly number[];
  falseStarts: number;
}

export interface RunStats {
  flick: FlickStats;
  track: TrackStats;
  react: ReactStats;
}

export interface RunScore {
  flick: number;
  track: number;
  react: number;
  total: number;
}
