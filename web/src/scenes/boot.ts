import Phaser from "phaser";
import { WORLD } from "../config/game";
import { COLORS } from "../ui/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create(): void {
    const graphics = this.add.graphics();
    const top = Phaser.Display.Color.IntegerToColor(COLORS.skyTop);
    const bottom = Phaser.Display.Color.IntegerToColor(COLORS.skyBottom);
    const bands = 64;
    for (let i = 0; i < bands; i++) {
      const mix = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, bands - 1, i);
      graphics.fillStyle(Phaser.Display.Color.GetColor(mix.r, mix.g, mix.b), 1);
      graphics.fillRect(0, (i * WORLD.height) / bands, WORLD.width, WORLD.height / bands + 1);
    }
    graphics.generateTexture("sky", WORLD.width, WORLD.height);
    graphics.destroy();
    this.scene.start("Attract");
  }
}
