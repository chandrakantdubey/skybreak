import Phaser from "phaser";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

const CENTER = { x: 560, y: 600 };
const RADIUS = 280;
const AXES = [
  { key: "flick", label: "Flick", angle: -Math.PI / 2 },
  { key: "track", label: "Track", angle: Math.PI / 6 },
  { key: "react", label: "React", angle: (5 * Math.PI) / 6 },
] as const;

export class ResultsScene extends SkyScene {
  private countdown: Phaser.GameObjects.Text | undefined;
  private percentile: Phaser.GameObjects.Text | undefined;

  constructor() {
    super("Results");
  }

  protected build(): void {
    const summary = this.ctx.recorder.summary();
    if (!summary) {
      this.ctx.machine.dispatch("RESET", this.ctx.now());
      return;
    }

    this.drawProfile(summary.profile);
    const { score, rank, numbers } = summary;

    this.label(1280, 220, rank.toUpperCase(), 120, CSS.accent, true);
    this.label(1280, 340, `${score.total} / 3000`, 80, CSS.text, true);
    this.percentile = this.label(1280, 420, "", 40, CSS.dim);

    const reaction = numbers.medianReactionMs === undefined ? "none" : `${numbers.medianReactionMs} ms`;
    this.label(1280, 540, `Accuracy ${numbers.accuracyPct}%`, 54);
    this.label(1280, 620, `On target ${numbers.onTargetPct}%`, 54);
    this.label(1280, 700, `Reaction ${reaction}`, 54);

    this.button(1280, 860, 520, "CONTINUE", () => this.advance());
    this.countdown = this.label(1280, 970, "", 36, CSS.dim);
    void this.loadPercentile(score.total);
  }

  protected override tick(): void {
    const remaining = this.ctx.machine.remainingMs(this.ctx.now());
    if (remaining !== undefined) this.countdown?.setText(`Returning in ${Math.ceil(remaining / 1000)}`);
  }

  private async loadPercentile(total: number): Promise<void> {
    try {
      const { today, allTime } = await this.ctx.store.percentile(total);
      this.percentile?.setText(`Better than ${today}% today, ${allTime}% all time`);
    } catch {
      this.percentile?.setText("");
    }
  }

  private drawProfile(profile: { flick: number; track: number; react: number }): void {
    const g = this.add.graphics();
    const point = (angle: number, scale: number) => ({
      x: CENTER.x + Math.cos(angle) * RADIUS * scale,
      y: CENTER.y + Math.sin(angle) * RADIUS * scale,
    });
    for (const ring of [0.33, 0.66, 1]) {
      g.lineStyle(3, 0xffffff, 0.35);
      g.strokePoints(AXES.map((a) => point(a.angle, ring)), true);
    }
    for (const axis of AXES) {
      const end = point(axis.angle, 1);
      g.lineStyle(3, 0xffffff, 0.35);
      g.lineBetween(CENTER.x, CENTER.y, end.x, end.y);
      const text = point(axis.angle, 1.28);
      this.label(text.x, text.y, axis.label, 44, CSS.text, true);
    }
    const shape = AXES.map((a) => point(a.angle, Math.max(0.04, profile[a.key])));
    g.fillStyle(COLORS.drone, 0.75);
    g.fillPoints(shape.map((p) => new Phaser.Geom.Point(p.x, p.y)), true);
    g.lineStyle(6, 0xffffff, 1);
    g.strokePoints(shape, true);
  }
}

