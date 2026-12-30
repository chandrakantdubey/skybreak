import { describe, expect, it, vi } from "vitest";
import { createDisposer } from "./disposer";

describe("createDisposer", () => {
  it("removes every registered listener on dispose", () => {
    const target = new EventTarget();
    const add = vi.spyOn(target, "addEventListener");
    const remove = vi.spyOn(target, "removeEventListener");
    const disposer = createDisposer();
    const handler = vi.fn();

    disposer.listen(target, "click", handler);
    disposer.listen(target, "keydown", handler);
    expect(add).toHaveBeenCalledTimes(2);

    disposer.dispose();
    expect(remove).toHaveBeenCalledTimes(2);
    target.dispatchEvent(new Event("click"));
    expect(handler).not.toHaveBeenCalled();
  });

  it("runs custom cleanups once, in reverse order", () => {
    const order: number[] = [];
    const disposer = createDisposer();
    disposer.add(() => order.push(1));
    disposer.add(() => order.push(2));
    disposer.dispose();
    disposer.dispose();
    expect(order).toEqual([2, 1]);
  });

  it("clears intervals and timeouts", () => {
    vi.useFakeTimers();
    const disposer = createDisposer();
    const tick = vi.fn();
    disposer.setInterval(tick, 100);
    disposer.setTimeout(tick, 50);
    disposer.dispose();
    vi.advanceTimersByTime(1000);
    expect(tick).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("reports how many resources are live", () => {
    const disposer = createDisposer();
    disposer.listen(new EventTarget(), "x", () => undefined);
    expect(disposer.size).toBe(1);
    disposer.dispose();
    expect(disposer.size).toBe(0);
  });
});
