import Phaser from "phaser";
import { GAME, WORLD } from "../config/game";
import { createReactGame, type ReactGame, type ReactPhase } from "../core/reactGame";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

const PAD = { x: WORLD.width / 2, y: WORLD.height / 2, size: 560 };

export class ReactScene extends SkyScene {
  private game_: ReactGame | undefined;
  private graphics: Phaser.GameObjects.Graphics | undefined;
  private caption: Phaser.GameObjects.Text | undefined;
  private last: Phaser.GameObjects.Text | undefined;
  private timer: Phaser.GameObjects.Text | undefined;
  private shown: ReactPhase | undefined;

  constructor() {
    super("React");
  }

  protected build(): void {
    const seed = this.ctx.runSeeds?.react ?? 3;
    this.game_ = createReactGame(seed, {
      delayMs: GAME.react.delayMs,
      goWindowMs: GAME.react.goWindowMs,
      lockoutMs: GAME.react.lockoutMs,
      anticipationMs: GAME.react.anticipationMs,
      durationMs: GAME.phaseMs,
    });
    this.graphics = this.add.graphics();
    this.ctx.probe.reactPhase = () => this.game_?.phase;
    this.label(WORLD.width / 2, 60, "REACT", 44, CSS.dim, true);
    this.caption = this.label(PAD.x, PAD.y, "", 120, CSS.ink, true);
    this.last = this.label(PAD.x, PAD.y + PAD.size / 2 + 90, "", 64, CSS.text, true);
    this.timer = this.label(WORLD.width - 140, 60, "", 56, CSS.text, true);
    this.shown = undefined;

    this.input.on("pointerdown", () => {
      const game = this.game_;
      if (!game) return;
      const before = game.stats;
      const phaseBefore = game.phase;
      game.click();
      const after = game.stats;
      if (after.falseStarts > before.falseStarts) {
        this.ctx.audio.play("false");
        this.last?.setText("Too soon").setColor(CSS.bad);
      } else if (after.reactionTimesMs.length > before.reactionTimesMs.length && phaseBefore === "go") {
        const ms = Math.round(after.reactionTimesMs[after.reactionTimesMs.length - 1] as number);
        this.ctx.audio.play("pop");
        this.last?.setText(`${ms} ms`).setColor(CSS.good);
      }
    });
  }

  protected override tick(delta: number): void {
    const game = this.game_;
    if (!game) return;
    game.update(Math.min(delta, GAME.maxFrameMs));
    if (game.phase !== this.shown) {
      this.shown = game.phase;
      this.drawPad(game.phase);
      if (game.phase === "go") this.ctx.audio.play("go");
    }
    this.timer?.setText(String(Math.max(0, Math.ceil((GAME.phaseMs - game.elapsedMs) / 1000))));
    if (game.done) {
      this.ctx.recorder.setReact(game.stats);
      this.ctx.audio.play("finish");
      this.advance();
      this.game_ = undefined;
    }
  }

  private drawPad(phase: ReactPhase): void {
    const g = this.graphics;
    if (!g) return;
    const half = PAD.size / 2;
    g.clear();
    if (phase === "go") {
      g.fillStyle(COLORS.good, 1);
      g.fillCircle(PAD.x, PAD.y, half);
      this.caption?.setText("CLICK");
    } else if (phase === "lockout") {
      g.fillStyle(COLORS.bad, 1);
      g.fillRoundedRect(PAD.x - half, PAD.y - half, PAD.size, PAD.size, 40);
      g.lineStyle(24, COLORS.ink, 1);
      g.lineBetween(PAD.x - 140, PAD.y - 220, PAD.x + 140, PAD.y - 100);
      g.lineBetween(PAD.x + 140, PAD.y - 220, PAD.x - 140, PAD.y - 100);
      this.caption?.setText("WAIT");
    } else {
      g.fillStyle(COLORS.wait, 1);
      g.fillRoundedRect(PAD.x - half, PAD.y - half, PAD.size, PAD.size, 40);
      this.caption?.setText("WAIT");
    }
  }
}
