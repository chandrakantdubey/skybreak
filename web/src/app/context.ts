import type { Machine } from "@skybreak/shared";
import type { Audio } from "../audio/synth";
import type { RunRecorder } from "../core/runRecorder";
import type { SettingsStore } from "../core/settings";
import type { BoardStore, SubmitResult } from "../store/types";

export interface Probe {
  targets(): ReadonlyArray<{ x: number; y: number; ageMs: number }>;
  drone(): { x: number; y: number } | undefined;
  reactPhase(): string | undefined;
}

export interface AppContext {
  machine: Machine;
  store: BoardStore;
  settings: SettingsStore;
  audio: Audio;
  recorder: RunRecorder;
  now(): number;
  timeScale: number;
  probe: Probe;
  lastResult?: SubmitResult;
  runSeeds?: { flick: number; track: number; react: number };
}
