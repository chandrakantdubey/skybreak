import Phaser from "phaser";
import { GAME, WORLD } from "../config/game";
import { CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

export class WarmupScene extends SkyScene {
  private elapsed = 0;
  private shown = 0;
  private counter: Phaser.GameObjects.Text | undefined;

  constructor() {
    super("Warmup");
  }

  protected build(): void {
    this.elapsed = 0;
    this.shown = 0;
    this.label(WORLD.width / 2, 260, "GET READY", 96, CSS.dim, true);
    this.counter = this.label(WORLD.width / 2, 540, "", 340, CSS.accent, true);
    this.label(WORLD.width / 2, 860, "Flick, then track, then react. 90 seconds.", 48, CSS.text);
  }

  protected override tick(delta: number): void {
    this.elapsed += Math.min(delta, GAME.maxFrameMs);
    const remaining = Math.ceil((GAME.warmupMs - this.elapsed) / 1000);
    if (remaining !== this.shown && remaining > 0) {
      this.shown = remaining;
      this.counter?.setText(String(remaining));
      this.ctx.audio.play("tick");
    }
    if (this.elapsed >= GAME.warmupMs) this.advance();
  }
}
