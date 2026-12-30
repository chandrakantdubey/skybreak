export const SCORING = {
  phaseMax: 1000,
  flick: {
    hitRateWeight: 0.5,
    precisionWeight: 0.3,
    speedWeight: 0.2,
    fastHitMs: 250,
    slowHitMs: 1000,
  },
  react: {
    fastMs: 200,
    slowMs: 580,
    falseStartPenalty: 100,
  },
} as const;

export const RANKS = [
  { name: "Mist", minTotal: 0 },
  { name: "Cirrus", minTotal: 600 },
  { name: "Cumulus", minTotal: 1200 },
  { name: "Cumulonimbus", minTotal: 1800 },
  { name: "Stratosphere", minTotal: 2400 },
] as const;
