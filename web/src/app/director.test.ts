import { describe, expect, it, vi } from "vitest";
import { createMachine } from "@skybreak/shared";
import { createRunRecorder } from "../core/runRecorder";
import { createDirector, SCENE_FOR } from "./director";

function setup() {
  const sceneControl = { stopAll: vi.fn(), start: vi.fn() };
  const recorder = createRunRecorder();
  const ctx = { recorder, lastResult: { entry: {} } } as never;
  const director = createDirector({ ctx, scenes: sceneControl, seed: () => 100 });
  const machine = createMachine({ timeouts: {}, now: 0, onChange: director.onChange });
  return { sceneControl, recorder, ctx: ctx as { runSeeds?: unknown; lastResult?: unknown }, machine };
}

describe("director", () => {
  it("maps every phase to a scene", () => {
    expect(Object.keys(SCENE_FOR)).toHaveLength(8);
  });

  it("switches scenes on every transition", () => {
    const { sceneControl, machine } = setup();
    machine.dispatch("START", 0);
    expect(sceneControl.stopAll).toHaveBeenCalledTimes(1);
    expect(sceneControl.start).toHaveBeenLastCalledWith("Warmup");
    machine.dispatch("DONE", 0);
    expect(sceneControl.start).toHaveBeenLastCalledWith("Flick");
  });

  it("seeds a new run when play starts", () => {
    const { ctx, machine } = setup();
    machine.dispatch("START", 0);
    expect(ctx.runSeeds).toEqual({ flick: 100, track: 101, react: 102 });
  });

  it("clears the previous run when returning to attract", () => {
    const { ctx, recorder, machine } = setup();
    machine.dispatch("START", 0);
    recorder.setTrack({ onTargetMs: 1, totalMs: 1 });
    machine.dispatch("RESET", 0);
    expect(ctx.lastResult).toBeUndefined();
    expect(recorder.summary()).toBeUndefined();
  });
});
