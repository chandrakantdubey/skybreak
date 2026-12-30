import Phaser from "phaser";
import { GAME, WORLD } from "../config/game";
import { createFlickGame, type FlickGame } from "../core/flickGame";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

export class FlickScene extends SkyScene {
  private game_: FlickGame | undefined;
  private graphics: Phaser.GameObjects.Graphics | undefined;
  private timer: Phaser.GameObjects.Text | undefined;
  private hits: Phaser.GameObjects.Text | undefined;

  constructor() {
    super("Flick");
  }

  protected build(): void {
    const seed = this.ctx.runSeeds?.flick ?? 1;
    this.game_ = createFlickGame(seed, {
      bounds: WORLD,
      radius: GAME.flick.radius,
      lifeMs: GAME.flick.lifeMs,
      armMs: GAME.flick.armMs,
      spawnGapMs: GAME.flick.spawnGapMs,
      maxConcurrent: GAME.flick.maxConcurrent,
      margin: GAME.flick.margin,
      minSeparation: GAME.flick.minSeparation,
      minDistanceFromPointer: GAME.flick.minDistanceFromPointer,
      durationMs: GAME.phaseMs,
    });
    this.graphics = this.add.graphics();
    this.ctx.probe.targets = () => this.game_?.targets ?? [];
    this.label(WORLD.width / 2, 60, "FLICK", 44, CSS.dim, true);
    const hint = this.label(WORLD.width / 2, WORLD.height / 2, "Click the orbs", 72, CSS.text, true);
    this.tweens.add({ targets: hint, alpha: 0, delay: 1500, duration: 600 });
    this.timer = this.label(WORLD.width - 140, 60, "", 56, CSS.text, true);
    this.hits = this.label(140, 60, "", 56, CSS.accent, true);

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const result = this.game_?.click(pointer.x, pointer.y);
      if (!result) return;
      this.ctx.audio.play(result.hit ? "pop" : "miss");
      if (result.hit && result.target && !this.ctx.settings.get().reducedMotion) {
        this.burst(result.target.x, result.target.y);
      }
    });
  }

  protected override tick(delta: number): void {
    const game = this.game_;
    if (!game) return;
    game.update(Math.min(delta, GAME.maxFrameMs));
    this.draw(game);
    this.timer?.setText(String(Math.max(0, Math.ceil((GAME.phaseMs - game.elapsedMs) / 1000))));
    this.hits?.setText(String(game.stats.hits));
    if (game.done) {
      this.ctx.recorder.setFlick(game.stats);
      this.ctx.audio.play("finish");
      this.advance();
      this.game_ = undefined;
    }
  }

  private draw(game: FlickGame): void {
    const g = this.graphics;
    if (!g) return;
    g.clear();
    for (const t of game.targets) {
      const armed = t.ageMs >= GAME.flick.armMs;
      const life = 1 - t.ageMs / GAME.flick.lifeMs;
      g.fillStyle(COLORS.orb, armed ? 1 : 0.45);
      g.fillCircle(t.x, t.y, t.radius);
      g.lineStyle(8, 0xffffff, 1);
      g.strokeCircle(t.x, t.y, t.radius);
      g.fillStyle(COLORS.ink, 1);
      g.fillCircle(t.x, t.y, t.radius * 0.28);
      g.lineStyle(6, COLORS.drone, 1);
      g.beginPath();
      g.arc(t.x, t.y, t.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life, false);
      g.strokePath();
    }
  }

  private burst(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dot = this.add.circle(x, y, 8, COLORS.orb);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * 90,
        y: y + Math.sin(angle) * 90,
        alpha: 0,
        duration: 260,
        onComplete: () => dot.destroy(),
      });
    }
  }
}
