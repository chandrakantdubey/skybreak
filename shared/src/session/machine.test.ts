import { describe, expect, it, vi } from "vitest";
import { createMachine, type Phase } from "./machine";

const timeouts = { RESULTS: 20000, INITIALS: 20000, BOARD: 15000 };

function setup(start = 0) {
  const onChange = vi.fn();
  const machine = createMachine({ timeouts, now: start, onChange });
  return { machine, onChange };
}

function playToResults(machine: ReturnType<typeof createMachine>) {
  machine.dispatch("START", 0);
  machine.dispatch("DONE", 1);
  machine.dispatch("DONE", 2);
  machine.dispatch("DONE", 3);
  machine.dispatch("DONE", 4);
}

describe("machine flow", () => {
  it("starts in ATTRACT", () => {
    expect(setup().machine.state).toBe("ATTRACT");
  });

  it("walks the full loop", () => {
    const { machine } = setup();
    const seen: Phase[] = [machine.state];
    for (const event of ["START", "DONE", "DONE", "DONE", "DONE", "DONE", "DONE", "DONE"] as const) {
      machine.dispatch(event, 0);
      seen.push(machine.state);
    }
    expect(seen).toEqual([
      "ATTRACT",
      "WARMUP",
      "FLICK",
      "TRACK",
      "REACT",
      "RESULTS",
      "INITIALS",
      "BOARD",
      "ATTRACT",
    ]);
  });

  it("ignores START outside ATTRACT", () => {
    const { machine } = setup();
    machine.dispatch("START", 0);
    machine.dispatch("START", 0);
    expect(machine.state).toBe("WARMUP");
  });

  it("notifies on every change but not on ignored events", () => {
    const { machine, onChange } = setup();
    machine.dispatch("DONE", 0);
    expect(onChange).not.toHaveBeenCalled();
    machine.dispatch("START", 0);
    expect(onChange).toHaveBeenCalledWith("WARMUP", "ATTRACT");
  });
});

describe("hard reset", () => {
  it("returns to ATTRACT from any state", () => {
    for (const steps of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const { machine } = setup();
      machine.dispatch("START", 0);
      for (let i = 0; i < steps; i++) machine.dispatch("DONE", 0);
      machine.dispatch("RESET", 0);
      expect(machine.state).toBe("ATTRACT");
    }
  });
});

describe("idle timeout", () => {
  it("never resets during a run", () => {
    const { machine } = setup();
    machine.dispatch("START", 0);
    machine.tick(1_000_000);
    expect(machine.state).toBe("WARMUP");
  });

  it("resets RESULTS after its timeout without input", () => {
    const { machine } = setup();
    playToResults(machine);
    machine.tick(4 + 19999);
    expect(machine.state).toBe("RESULTS");
    machine.tick(4 + 20000);
    expect(machine.state).toBe("ATTRACT");
  });

  it("extends the deadline on input", () => {
    const { machine } = setup();
    playToResults(machine);
    machine.input(15000);
    machine.tick(30000);
    expect(machine.state).toBe("RESULTS");
    machine.tick(35000);
    expect(machine.state).toBe("ATTRACT");
  });

  it("uses the shorter BOARD timeout", () => {
    const { machine } = setup();
    playToResults(machine);
    machine.dispatch("DONE", 10);
    machine.dispatch("DONE", 20);
    expect(machine.state).toBe("BOARD");
    machine.tick(20 + 15000);
    expect(machine.state).toBe("ATTRACT");
  });

  it("reports remaining time for countdown displays", () => {
    const { machine } = setup();
    playToResults(machine);
    expect(machine.remainingMs(4 + 5000)).toBe(15000);
  });

  it("reports no remaining time in states without a timeout", () => {
    const { machine } = setup();
    expect(machine.remainingMs(100)).toBeUndefined();
  });
});
