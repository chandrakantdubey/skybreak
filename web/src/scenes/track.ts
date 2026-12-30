import Phaser from "phaser";
import { GAME, WORLD } from "../config/game";
import { createTrackGame, type TrackGame } from "../core/trackGame";
import { COLORS, CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

export class TrackScene extends SkyScene {
  private game_: TrackGame | undefined;
  private graphics: Phaser.GameObjects.Graphics | undefined;
  private timer: Phaser.GameObjects.Text | undefined;
  private share: Phaser.GameObjects.Text | undefined;
  private wasOnTarget = false;

  constructor() {
    super("Track");
  }

  protected build(): void {
    const seed = this.ctx.runSeeds?.track ?? 2;
    this.game_ = createTrackGame(seed, {
      bounds: WORLD,
      radius: GAME.track.radius,
      margin: GAME.track.margin,
      minSpeed: GAME.track.minSpeed,
      maxSpeed: GAME.track.maxSpeed,
      turnIntervalMs: GAME.track.turnIntervalMs,
      durationMs: GAME.phaseMs,
    });
    this.graphics = this.add.graphics();
    this.ctx.probe.drone = () => this.game_?.drone;
    this.label(WORLD.width / 2, 60, "TRACK", 44, CSS.dim, true);
    const hint = this.label(WORLD.width / 2, WORLD.height - 120, "Hold the button on the drone", 64, CSS.text, true);
    this.tweens.add({ targets: hint, alpha: 0, delay: 2000, duration: 600 });
    this.timer = this.label(WORLD.width - 140, 60, "", 56, CSS.text, true);
    this.share = this.label(140, 60, "", 56, CSS.accent, true);
    this.wasOnTarget = false;
  }

  protected override tick(delta: number): void {
    const game = this.game_;
    if (!game) return;
    const pointer = this.input.activePointer;
    game.update(Math.min(delta, GAME.maxFrameMs), { x: pointer.x, y: pointer.y, down: pointer.isDown });
    this.draw(game);
    if (game.onTarget !== this.wasOnTarget) {
      this.wasOnTarget = game.onTarget;
      if (game.onTarget) this.ctx.audio.play("tick");
    }
    const { onTargetMs, totalMs } = game.stats;
    this.timer?.setText(String(Math.max(0, Math.ceil((GAME.phaseMs - totalMs) / 1000))));
    this.share?.setText(`${totalMs > 0 ? Math.round((onTargetMs / totalMs) * 100) : 0}%`);
    if (game.done) {
      this.ctx.recorder.setTrack(game.stats);
      this.ctx.audio.play("finish");
      this.advance();
      this.game_ = undefined;
    }
  }

  private draw(game: TrackGame): void {
    const g = this.graphics;
    if (!g) return;
    const { x, y } = game.drone;
    const r = game.radius;
    g.clear();
    g.lineStyle(10, game.onTarget ? COLORS.good : 0xffffff, 1);
    g.strokeCircle(x, y, r + 18);
    g.fillStyle(COLORS.drone, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x, y - r),
        new Phaser.Geom.Point(x + r, y),
        new Phaser.Geom.Point(x, y + r),
        new Phaser.Geom.Point(x - r, y),
      ],
      true,
    );
    g.fillStyle(COLORS.ink, 1);
    g.fillCircle(x, y, r * 0.25);
  }
}
