import { PHASE_MS } from "@skybreak/shared";

export const WORLD = { width: 1920, height: 1080 } as const;

export const GAME = {
  warmupMs: 3000,
  phaseMs: PHASE_MS,
  maxFrameMs: 50,
  flick: {
    radius: 56,
    lifeMs: 1500,
    armMs: 100,
    spawnGapMs: { min: 250, max: 600 },
    maxConcurrent: { min: 1, max: 3 },
    margin: 120,
    minSeparation: 40,
    minDistanceFromPointer: 220,
  },
  track: {
    radius: 70,
    margin: 140,
    minSpeed: 120,
    maxSpeed: 380,
    turnIntervalMs: { min: 700, max: 1500 },
  },
  react: {
    delayMs: { min: 1000, max: 3000 },
    goWindowMs: 1500,
    lockoutMs: 1000,
    anticipationMs: 100,
  },
  idleMs: { RESULTS: 20000, INITIALS: 20000, BOARD: 15000 },
} as const;
