export const PHASE_MS = 30000;

export const LIMITS = {
  phaseMs: PHASE_MS,
  phaseToleranceMs: 1000,
  flick: {
    maxSpawned: 120,
    maxClicks: 400,
    minHitMs: 80,
    maxHitMs: 3000,
  },
  react: {
    maxAttempts: 40,
    minReactionMs: 100,
    maxReactionMs: 3000,
  },
} as const;
