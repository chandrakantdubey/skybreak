import Phaser from "phaser";
import type { AppContext } from "../app/context";
import { GAME, WORLD } from "../config/game";
import { createDisposer, type Disposer } from "../core/disposer";
import { createStepper } from "../core/stepper";
import { COLORS, CSS, FONT } from "../ui/theme";

const stepper = createStepper(GAME.maxFrameMs);

const CLOUDS = [
  { x: 260, y: 180, scale: 1.2, speed: 6 },
  { x: 900, y: 120, scale: 0.8, speed: 9 },
  { x: 1500, y: 300, scale: 1.5, speed: 5 },
  { x: 500, y: 820, scale: 1.0, speed: 7 },
  { x: 1300, y: 900, scale: 1.3, speed: 4 },
];

export abstract class SkyScene extends Phaser.Scene {
  protected disposer: Disposer = createDisposer();
  private finished = false;
  private clouds: Array<{ shape: Phaser.GameObjects.Ellipse[]; speed: number }> = [];

  protected get ctx(): AppContext {
    return this.registry.get("ctx") as AppContext;
  }

  protected advance(): void {
    if (this.finished) return;
    this.finished = true;
    this.ctx.machine.dispatch("DONE", this.ctx.now());
  }

  create(): void {
    this.finished = false;
    this.disposer = createDisposer();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.disposer.dispose());
    this.drawSky();
    this.build();
  }

  protected abstract build(): void;

  override update(_time: number, delta: number): void {
    if (!this.ctx.settings.get().reducedMotion) this.driftClouds(delta);
    stepper.run(delta, this.ctx.timeScale, (dt) => this.tick(dt), () => this.finished);
  }

  protected tick(_delta: number): void {}

  private driftClouds(delta: number): void {
    for (const cloud of this.clouds) {
      for (const part of cloud.shape) {
        part.x += (cloud.speed * delta) / 1000;
        if (part.x > WORLD.width + 300) part.x -= WORLD.width + 600;
      }
    }
  }

  protected label(
    x: number,
    y: number,
    text: string,
    size: number,
    color: string = CSS.text,
    bold = false,
  ): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal" })
      .setOrigin(0.5);
  }

  protected button(x: number, y: number, width: number, text: string, onClick: () => void, enabled = true) {
    const height = 96;
    const box = this.add
      .rectangle(x, y, width, height, enabled ? COLORS.drone : 0x6b7a90)
      .setStrokeStyle(4, 0xffffff);
    const caption = this.label(x, y, text, 40, CSS.ink, true);
    if (enabled) {
      box.setInteractive({ useHandCursor: true });
      box.on("pointerdown", () => {
        this.ctx.audio.play("confirm");
        onClick();
      });
    }
    return { box, caption };
  }

  private drawSky(): void {
    this.add.image(WORLD.width / 2, WORLD.height / 2, "sky");
    this.clouds = CLOUDS.map(({ x, y, scale, speed }) => ({
      speed,
      shape: [
        this.add.ellipse(x, y, 320 * scale, 90 * scale, COLORS.cloud, 0.18),
        this.add.ellipse(x - 90 * scale, y + 20 * scale, 200 * scale, 70 * scale, COLORS.cloud, 0.18),
        this.add.ellipse(x + 100 * scale, y + 25 * scale, 220 * scale, 60 * scale, COLORS.cloud, 0.18),
      ],
    }));
  }
}
