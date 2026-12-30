import Phaser from "phaser";
import type { ScoreEntry } from "@skybreak/shared";
import { WORLD } from "../config/game";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

const PANEL_MS = 6000;

export class AttractScene extends SkyScene {
  private board: Phaser.GameObjects.Text | undefined;
  private demoOrb: Phaser.GameObjects.Arc | undefined;
  private elapsed = 0;

  constructor() {
    super("Attract");
  }

  protected build(): void {
    this.elapsed = 0;
    this.label(WORLD.width / 2, 200, "SKYBREAK", 160, CSS.text, true);
    this.label(WORLD.width / 2, 320, "Flick. Track. React.", 54, CSS.dim);

    this.demoOrb = this.add.circle(WORLD.width / 2, 540, 56, COLORS.orb).setStrokeStyle(8, 0xffffff);
    this.board = this.label(WORLD.width / 2, 640, "", 48, CSS.text);
    this.board.setAlign("center").setLineSpacing(10);

    const prompt = this.label(WORLD.width / 2, 900, "CLICK TO PLAY", 96, CSS.accent, true);
    if (!this.ctx.settings.get().reducedMotion) {
      this.tweens.add({ targets: prompt, alpha: 0.55, duration: 1200, yoyo: true, repeat: -1 });
    }

    this.drawToggles();
    void this.loadBoard();

    this.input.once("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.y > WORLD.height - 90) return;
      this.ctx.audio.unlock();
      this.ctx.machine.dispatch("START", this.ctx.now());
    });
  }

  protected override tick(delta: number): void {
    this.elapsed += delta;
    const panel = Math.floor(this.elapsed / PANEL_MS) % 2;
    this.demoOrb?.setVisible(panel === 0);
    this.board?.setVisible(panel === 1);
    if (this.demoOrb && panel === 0) {
      const t = (this.elapsed % PANEL_MS) / PANEL_MS;
      this.demoOrb.setScale(1 + 0.15 * Math.sin(t * Math.PI * 8));
      this.demoOrb.x = WORLD.width / 2 + Math.sin(t * Math.PI * 2) * 300;
    }
  }

  private async loadBoard(): Promise<void> {
    let entries: ScoreEntry[] = [];
    try {
      entries = await this.ctx.store.top("today", 5);
    } catch {
      entries = [];
    }
    if (!this.board?.scene) return;
    const lines = entries.length
      ? entries.map((e, i) => `${i + 1}.  ${e.initials}   ${e.score.total}`)
      : ["No scores yet today", "Be the first"];
    this.board.setText(["TODAY'S TOP 5", "", ...lines].join("\n"));
  }

  private drawToggles(): void {
    const settings = this.ctx.settings;
    const sound = this.label(160, WORLD.height - 50, "", 34, CSS.dim);
    const motion = this.label(WORLD.width - 220, WORLD.height - 50, "", 34, CSS.dim);
    const refresh = (): void => {
      const s = settings.get();
      sound.setText(s.sound ? "Sound: on" : "Sound: off");
      motion.setText(s.reducedMotion ? "Reduced motion: on" : "Reduced motion: off");
    };
    refresh();
    sound.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
      settings.update({ sound: !settings.get().sound });
      refresh();
    });
    motion.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
      settings.update({ reducedMotion: !settings.get().reducedMotion });
      refresh();
    });
  }
}
