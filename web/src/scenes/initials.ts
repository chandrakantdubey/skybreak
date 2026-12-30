import Phaser from "phaser";
import { WORLD } from "../config/game";
import { createInitialsEditor, type InitialsEditor } from "../core/initialsEditor";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

const COLUMNS = [WORLD.width / 2 - 260, WORLD.width / 2, WORLD.width / 2 + 260];

export class InitialsScene extends SkyScene {
  private editor: InitialsEditor = createInitialsEditor();
  private letters: Phaser.GameObjects.Text[] = [];
  private status: Phaser.GameObjects.Text | undefined;
  private countdown: Phaser.GameObjects.Text | undefined;
  private submitting = false;
  private submit: ReturnType<SkyScene["button"]> | undefined;

  constructor() {
    super("Initials");
  }

  protected build(): void {
    this.editor = createInitialsEditor();
    this.submitting = false;
    this.label(WORLD.width / 2, 170, "YOUR INITIALS", 96, CSS.text, true);

    this.letters = COLUMNS.map((x, slot) => {
      this.arrow(x, 400, true, slot);
      this.arrow(x, 760, false, slot);
      return this.label(x, 580, this.editor.value[slot] ?? "A", 240, CSS.accent, true);
    });

    this.status = this.label(WORLD.width / 2, 890, "", 40, CSS.bad);
    this.submit = this.button(WORLD.width / 2, 970, 520, "SUBMIT", () => void this.save());
    this.countdown = this.label(WORLD.width - 220, WORLD.height - 50, "", 34, CSS.dim);
  }

  protected override tick(): void {
    const remaining = this.ctx.machine.remainingMs(this.ctx.now());
    if (remaining !== undefined) this.countdown?.setText(`Returning in ${Math.ceil(remaining / 1000)}`);
  }

  private arrow(x: number, y: number, up: boolean, slot: number): void {
    const half = 70;
    const sign = up ? -1 : 1;
    const g = this.add.graphics();
    g.fillStyle(COLORS.orb, 1);
    g.lineStyle(6, 0xffffff, 1);
    const points = [
      new Phaser.Geom.Point(x, y + sign * half),
      new Phaser.Geom.Point(x - half, y - sign * half * 0.6),
      new Phaser.Geom.Point(x + half, y - sign * half * 0.6),
    ];
    g.fillPoints(points, true);
    g.strokePoints(points, true);
    this.add
      .rectangle(x, y, 220, 220, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => {
        this.ctx.audio.play("tick");
        this.editor.step(slot, up ? 1 : -1);
        this.refresh();
      });
  }

  private refresh(): void {
    this.letters.forEach((text, slot) => text.setText(this.editor.value[slot] ?? "A"));
    this.status?.setText(this.editor.valid ? "" : "Pick other initials");
  }

  private async save(): Promise<void> {
    const summary = this.ctx.recorder.summary();
    if (this.submitting || !summary || !this.editor.valid) return;
    this.submitting = true;
    this.submit?.caption.setText("SAVING");
    try {
      this.ctx.lastResult = await this.ctx.store.submit({ initials: this.editor.value, stats: summary.stats });
      this.ctx.audio.play("finish");
      this.advance();
    } catch (error) {
      this.submitting = false;
      this.submit?.caption.setText("SUBMIT");
      this.status?.setText(error instanceof Error ? error.message : "Could not save");
    }
  }
}
