import { describe, expect, it, vi } from "vitest";
import { createStepper } from "./stepper";

describe("createStepper", () => {
  it("passes the frame straight through at normal speed", () => {
    const tick = vi.fn();
    createStepper(50).run(16, 1, tick, () => false);
    expect(tick.mock.calls).toEqual([[16]]);
  });

  it("splits a scaled frame into capped substeps", () => {
    const tick = vi.fn();
    createStepper(50).run(16, 10, tick, () => false);
    expect(tick.mock.calls.map(([ms]) => ms)).toEqual([50, 50, 50, 10]);
  });

  it("caps a long frame at normal speed", () => {
    const tick = vi.fn();
    createStepper(50).run(400, 1, tick, () => false);
    expect(tick.mock.calls).toEqual([[50]]);
  });

  it("stops substepping once the scene has finished", () => {
    let finished = false;
    const tick = vi.fn(() => {
      finished = true;
    });
    createStepper(50).run(16, 10, tick, () => finished);
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it("does not tick at all after finishing", () => {
    const tick = vi.fn();
    createStepper(50).run(16, 1, tick, () => true);
    expect(tick).not.toHaveBeenCalled();
  });
});
