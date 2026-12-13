/** Title-screen overlays: the save-slot picker and the feedback form. */
import { openSlots } from "@rcmh2/ui/slots";
import type { Game } from "./game";
import { fetchScores, renderScores, scoresAreLocal } from "./scores";
import { overlay } from "@rcmh2/ui/overlay";
import { openFeedback as openSharedFeedback } from "@rcmh2/ui/feedback";

/** Pick a save slot: the screen is shared with Completions. A finished game offers another go or the finale. */
export function openSlotPicker(game: Game, mode: "new" | "continue", pick: (slot: number) => void, fresh?: (slot: number) => void) {
  openSlots({
    game: "drill", mode,
    start: (n, cont) => {
      if (!cont) { (fresh ?? pick)(n); return; }
      // a finished game only has the finale left in it: ask, instead of dropping you back at the asteroid unannounced
      if (fresh && game.slotInfo(n)?.beaten) {
        const d = overlay(`<div class="ttitle">YOU BEAT THIS ONE</div><button class="tbtn2" id="tnew">NEW HITCH (keep your gear)</button><button class="tbtn2 alt" id="tfin">REPLAY THE FINALE</button><button class="tbtn2 alt" id="tback">BACK</button>`);
        d.querySelector<HTMLElement>("#tnew")!.onclick = () => { d.remove(); fresh(n); };
        d.querySelector<HTMLElement>("#tfin")!.onclick = () => { d.remove(); pick(n); };
        d.querySelector<HTMLElement>("#tback")!.onclick = () => d.remove();
        return;
      }
      pick(n);
    },
  });
}

/** The high-score board, from the main menu. */
export function openHighScores() {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div id="hsbody" class="hsbody"><div class="thint">Loading…</div></div><button class="tbtn2 alt" id="hsx">CLOSE</button>`);
  d.querySelector<HTMLElement>("#hsx")!.onclick = () => d.remove();
  fetchScores().then((rows) => { const box = d.querySelector<HTMLElement>("#hsbody"); if (!box) return; if (!rows) { box.innerHTML = '<div class="thint">The board is only available on the live site.</div>'; return; } if (!rows.length) { box.innerHTML = '<div class="thint">No scores yet. Be the first.</div>'; return; } renderScores(box, rows); if (scoresAreLocal) box.insertAdjacentHTML("beforeend", '<div class="thint" style="margin-top:8px">Scores saved in this browser only.</div>'); });
}

/** The feedback form is shared with the Completions game; notes go to this game's own table. */
export function openFeedback(version: string) { openSharedFeedback({ endpoint: "/api/drill/feedback", version, backupKey: "rcmh2.feedback" }); }
