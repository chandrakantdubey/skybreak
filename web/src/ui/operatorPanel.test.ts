import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSettings } from "../core/settings";
import { mountOperatorPanel } from "./operatorPanel";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const press = (key: string, init: KeyboardEventInit = {}) =>
  window.dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey: true, shiftKey: true, ...init }));

beforeEach(() => {
  document.body.innerHTML = "";
});

function setup(fetchFn = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))) {
  const settings = createSettings(memoryStorage(), false);
  const panel = mountOperatorPanel({ root: document.body, settings, fetchFn, onReset: vi.fn() });
  return { settings, panel, fetchFn };
}

describe("operator panel", () => {
  it("is hidden until the hotkey is pressed and toggles with it", () => {
    setup();
    const el = document.querySelector<HTMLElement>("[data-operator]")!;
    expect(el.hidden).toBe(true);
    press("O");
    expect(el.hidden).toBe(false);
    press("O");
    expect(el.hidden).toBe(true);
  });

  it("requires a second press to reset the day", async () => {
    const { fetchFn } = setup();
    press("O");
    const reset = document.querySelector<HTMLButtonElement>("[data-action=reset]")!;
    reset.click();
    expect(fetchFn).not.toHaveBeenCalled();
    reset.click();
    await Promise.resolve();
    expect(fetchFn).toHaveBeenCalledWith("/api/admin/reset-day", { method: "POST" });
  });

  it("toggles mute through settings", () => {
    const { settings } = setup();
    press("O");
    document.querySelector<HTMLButtonElement>("[data-action=mute]")!.click();
    expect(settings.get().sound).toBe(false);
  });

  it("sets the volume through settings", () => {
    const { settings } = setup();
    const slider = document.querySelector<HTMLInputElement>("[data-action=volume]")!;
    slider.value = "0.25";
    slider.dispatchEvent(new Event("input"));
    expect(settings.get().volume).toBe(0.25);
  });

  it("links to the CSV export", () => {
    setup();
    const link = document.querySelector<HTMLAnchorElement>("[data-action=export]")!;
    expect(link.getAttribute("href")).toBe("/api/admin/export.csv");
  });

  it("removes its listeners and element on dispose", () => {
    const { panel } = setup();
    panel.dispose();
    expect(document.querySelector("[data-operator]")).toBeNull();
    press("O");
    expect(document.querySelector("[data-operator]")).toBeNull();
  });
});
