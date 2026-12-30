import { createDisposer } from "../core/disposer";
import type { SettingsStore } from "../core/settings";

export interface OperatorPanelOptions {
  root: HTMLElement;
  settings: SettingsStore;
  fetchFn?: typeof fetch;
  onReset?: () => void;
}

export interface OperatorPanel {
  dispose(): void;
}

export function mountOperatorPanel(options: OperatorPanelOptions): OperatorPanel {
  const fetchFn = options.fetchFn ?? fetch;
  const disposer = createDisposer();
  const el = document.createElement("div");
  el.dataset.operator = "";
  el.hidden = true;
  el.className = "operator";
  el.innerHTML = `
    <strong>Operator</strong>
    <button data-action="reset" type="button">Reset today</button>
    <a data-action="export" href="/api/admin/export.csv" download="skybreak-scores.csv">Export CSV</a>
    <button data-action="mute" type="button"></button>
    <label>Volume <input data-action="volume" type="range" min="0" max="1" step="0.05" /></label>
    <small>Ctrl+Shift+O to close</small>`;
  options.root.append(el);
  disposer.add(() => el.remove());

  const reset = el.querySelector<HTMLButtonElement>("[data-action=reset]")!;
  const mute = el.querySelector<HTMLButtonElement>("[data-action=mute]")!;
  const volume = el.querySelector<HTMLInputElement>("[data-action=volume]")!;
  let armed = false;

  const renderMute = (): void => {
    mute.textContent = options.settings.get().sound ? "Mute" : "Unmute";
    volume.value = String(options.settings.get().volume);
  };
  renderMute();
  disposer.add(options.settings.subscribe(renderMute));

  disposer.listen(window, "keydown", ((event: KeyboardEvent) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "o") {
      el.hidden = !el.hidden;
      armed = false;
      reset.textContent = "Reset today";
    }
  }) as EventListener);

  disposer.listen(mute, "click", () => {
    options.settings.update({ sound: !options.settings.get().sound });
  });

  disposer.listen(volume, "input", () => {
    options.settings.update({ volume: Number(volume.value) });
  });

  disposer.listen(reset, "click", () => {
    if (!armed) {
      armed = true;
      reset.textContent = "Press again to confirm";
      return;
    }
    armed = false;
    reset.textContent = "Reset today";
    void fetchFn("/api/admin/reset-day", { method: "POST" }).then(() => options.onReset?.());
  });

  return { dispose: () => disposer.dispose() };
}
