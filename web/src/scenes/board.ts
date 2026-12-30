import Phaser from "phaser";
import type { ScoreEntry } from "@skybreak/shared";
import { WORLD } from "../config/game";
import { CSS } from "../ui/theme";
import { SkyScene } from "./skyScene";

export class BoardScene extends SkyScene {
  private countdown: Phaser.GameObjects.Text | undefined;
  private body: Phaser.GameObjects.Text | undefined;

  constructor() {
    super("Board");
  }

  protected build(): void {
    this.label(WORLD.width / 2, 130, "TODAY'S BOARD", 96, CSS.text, true);
    this.body = this.label(WORLD.width / 2, 560, "", 56, CSS.text);
    this.body.setAlign("left").setLineSpacing(14);
    this.countdown = this.label(WORLD.width / 2, 1000, "", 36, CSS.dim);
    this.button(WORLD.width / 2, 900, 520, "PLAY AGAIN", () => this.ctx.machine.dispatch("RESET", this.ctx.now()));
    void this.loadBoard();
  }

  protected override tick(): void {
    const remaining = this.ctx.machine.remainingMs(this.ctx.now());
    if (remaining !== undefined) this.countdown?.setText(`Returning in ${Math.ceil(remaining / 1000)}`);
  }

  private async loadBoard(): Promise<void> {
    let entries: ScoreEntry[] = [];
    try {
      entries = await this.ctx.store.top("today", 8);
    } catch {
      entries = [];
    }
    if (!this.body?.scene) return;
    const mine = this.ctx.lastResult?.entry.id;
    const lines = entries.map((e, i) => {
      const marker = e.id === mine ? ">" : " ";
      return `${marker} ${String(i + 1).padStart(2, " ")}.  ${e.initials}   ${String(e.score.total).padStart(4, " ")}   ${e.rank}`;
    });
    if (!this.ctx.store.online) {
      const note = this.ctx.store.mode === "server" ? "Saved. It joins the board when the server is back" : "Saved on this device";
      lines.push("", note);
    }
    this.body.setText(lines.join("\n"));
  }
}
