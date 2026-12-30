import { describe, expect, it } from "vitest";
import { createRunRecorder } from "./runRecorder";

const flick = { spawned: 10, hits: 5, clicks: 6, hitTimesMs: [400, 400, 400, 400, 400] };
const track = { onTargetMs: 10000, totalMs: 30000 };
const react = { reactionTimesMs: [250], falseStarts: 0 };

describe("createRunRecorder", () => {
  it("has no summary until all three phases are recorded", () => {
    const recorder = createRunRecorder();
    recorder.begin(1);
    recorder.setFlick(flick);
    recorder.setTrack(track);
    expect(recorder.summary()).toBeUndefined();
    recorder.setReact(react);
    expect(recorder.summary()?.score.total).toBeGreaterThan(0);
  });

  it("derives distinct seeds per phase from the run seed", () => {
    const recorder = createRunRecorder();
    const seeds = recorder.begin(100);
    expect(new Set([seeds.flick, seeds.track, seeds.react]).size).toBe(3);
    expect(recorder.begin(100)).toEqual(seeds);
  });

  it("clears recorded phases when a new run begins", () => {
    const recorder = createRunRecorder();
    recorder.begin(1);
    recorder.setFlick(flick);
    recorder.setTrack(track);
    recorder.setReact(react);
    recorder.begin(2);
    expect(recorder.summary()).toBeUndefined();
  });

  it("clears everything on reset", () => {
    const recorder = createRunRecorder();
    recorder.begin(1);
    recorder.setFlick(flick);
    recorder.setTrack(track);
    recorder.setReact(react);
    recorder.reset();
    expect(recorder.summary()).toBeUndefined();
  });
});
