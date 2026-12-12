import type { Game } from "./game";
import type { Player } from "@rcmh2/engine/player";
import { Tutorial as Guide } from "@rcmh2/ui/tutorial";

/** First-run guide: look, walk, run, use something (the steps are shared with Completions; the last two are this game's). */
export class Tutorial extends Guide {
  constructor(game: Game, player: Player, touch: boolean) {
    super({
      key: "rcmh2.tutorial.done", player, touch,
      blocked: () => game.paused || game.ui.panelOpen,
      click: () => game.sfx.click(), good: () => game.sfx.good(),
      after: (t) => [
        { text: () => touch ? "USE: tap the glowing gold USE button" : "USE: press E when the gold prompt shows up", done: () => t.used || game.doneIds.has("ppe") },   // signing in at the gate already taught this
        { text: () => "NICE. Your job card is top-left. Gold pins show where each job is. Good luck, Company Man.", done: () => t.closing > 8 },
      ],
    });
    game.onInteract = () => { this.used = true; };
  }
}
