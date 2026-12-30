import Phaser from "phaser";
import { createMachine } from "@skybreak/shared";
import { createAudio } from "./audio/synth";
import { createDirector } from "./app/director";
import type { AppContext, Probe } from "./app/context";
import { GAME, WORLD } from "./config/game";
import { createRunRecorder } from "./core/runRecorder";
import { createSettings } from "./core/settings";
import { createLocalStore } from "./store/localStore";
import { createPendingQueue } from "./store/pendingQueue";
import { createResilientStore } from "./store/resilientStore";
import { createServerStore } from "./store/serverStore";
import { chooseStoreMode } from "./store/storeMode";
import type { BoardStore } from "./store/types";
import { AttractScene } from "./scenes/attract";
import { BoardScene } from "./scenes/board";
import { BootScene } from "./scenes/boot";
import { FlickScene } from "./scenes/flick";
import { InitialsScene } from "./scenes/initials";
import { ReactScene } from "./scenes/react";
import { ResultsScene } from "./scenes/results";
import { TrackScene } from "./scenes/track";
import { WarmupScene } from "./scenes/warmup";
import { mountOperatorPanel } from "./ui/operatorPanel";
import "./ui/operator.css";

const HEALTH_TIMEOUT_MS = 1500;
const IDLE_CHECK_MS = 250;

async function createStore(): Promise<BoardStore> {
  const local = { ...createLocalStore({ storage: localStorage }), mode: "local" as const, online: false };
  const probe = () => fetch("/api/health", { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
  if ((await chooseStoreMode(location.search, probe)) === "local") return local;
  return createResilientStore(createServerStore(""), local, createPendingQueue(localStorage));
}

async function start(): Promise<void> {
  const settings = createSettings(localStorage, matchMedia("(prefers-reduced-motion: reduce)").matches);
  const audio = createAudio(settings);
  const store = await createStore();
  const now = (): number => performance.now();

  const params = new URLSearchParams(location.search);
  const debug = params.get("debug") === "1";
  const probe: Probe = { targets: () => [], drone: () => undefined, reactPhase: () => undefined };
  const ctx = {
    store,
    settings,
    audio,
    recorder: createRunRecorder(),
    now,
    probe,
    timeScale: debug ? Number(params.get("timescale") ?? 1) || 1 : 1,
  } as AppContext;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: WORLD.width,
    height: WORLD.height,
    backgroundColor: "#0b1d3a",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60 },
    scene: [
      BootScene,
      AttractScene,
      WarmupScene,
      FlickScene,
      TrackScene,
      ReactScene,
      ResultsScene,
      InitialsScene,
      BoardScene,
    ],
  });

  const director = createDirector({
    ctx,
    seed: () => Math.floor(Math.random() * 2 ** 31),
    scenes: {
      stopAll: () => game.scene.getScenes(true).forEach((scene) => game.scene.stop(scene.scene.key)),
      start: (key) => game.scene.start(key),
    },
  });
  ctx.machine = createMachine({ timeouts: GAME.idleMs, now: now(), onChange: director.onChange });
  game.registry.set("ctx", ctx);
  if (debug) Object.assign(window, { __skybreak: { ctx, probe, game } });

  const touch = (): void => ctx.machine.input(now());
  window.addEventListener("pointerdown", touch);
  window.addEventListener("pointermove", touch);
  window.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("error", () => ctx.machine.dispatch("RESET", now()));
  window.addEventListener("unhandledrejection", () => ctx.machine.dispatch("RESET", now()));
  setInterval(() => ctx.machine.tick(now()), IDLE_CHECK_MS);

  mountOperatorPanel({ root: document.body, settings, onReset: () => undefined });
}

void start();
