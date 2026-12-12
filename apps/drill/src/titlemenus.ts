/** Title-screen overlays: the save-slot picker and the feedback form. */
import type { Game } from "./game";
import { fetchScores, renderScores, scoresAreLocal } from "./scores";
import { overlay } from "@rcmh2/ui/overlay";
import { openFeedback as openSharedFeedback } from "@rcmh2/ui/feedback";

/** Pick one of the save slots. mode "new" starts a game in the slot (asking before it overwrites one), "continue" loads one. */
export function openSlotPicker(game: Game, mode: "new" | "continue", pick: (slot: number) => void, fresh?: (slot: number) => void) {
  const rows = [1, 2, 3].map((n) => {
    const info = game.slotInfo(n);
    const stars = info?.stars ? "★".repeat(Math.min(5, info.stars)) : "";
    const star = stars || info?.beaten ? `<i style="color:#ffd24a;font-style:normal">${stars || "★"}${info?.beaten ? " BEATEN" + (info.grade ? " (" + info.grade + ")" : "") : ""}</i> · ` : "";
    const label = info ? `${star}DAY ${info.day} · ${Math.round(info.depth).toLocaleString("en-US")} FT${info.done ? " · " + info.done + " JOBS" : ""}<small>${new Date(info.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small>` : "EMPTY<small>nothing saved here</small>";
    const off = mode === "continue" && !info;
    return `<button class="tslot" data-n="${n}" ${off ? "disabled" : ""}><b>SLOT ${n}</b><span>${label}</span></button>`;
  }).join("");
  const d = overlay(`<div class="ttitle">${mode === "new" ? "START NEW: PICK A SLOT" : "CONTINUE: PICK A SAVE"}</div>${rows}<div class="thint" id="tmsg">${mode === "new" ? "Starting over a used slot replaces that save." : ""}</div><button class="tbtn2 alt" id="tmx">CANCEL</button>`);
  let armed = 0;
  d.querySelectorAll<HTMLButtonElement>(".tslot").forEach((b) => b.onclick = () => {
    const n = Number(b.dataset.n);
    if (mode === "new" && game.slotInfo(n) && armed !== n) { armed = n; (d.querySelector("#tmsg") as HTMLElement).textContent = "Slot " + n + " has a save. Press it again to replace it."; b.classList.add("warn"); return; }
    // a finished game only has the finale left in it: ask, instead of dropping you back at the asteroid unannounced
    if (mode === "continue" && fresh && game.slotInfo(n)?.beaten) {
      d.querySelector(".tbox")!.innerHTML = `<div class="ttitle">YOU BEAT THIS ONE</div><button class="tbtn2" id="tnew">NEW HITCH (keep your gear)</button><button class="tbtn2 alt" id="tfin">REPLAY THE FINALE</button><button class="tbtn2 alt" id="tback">CANCEL</button>`;
      d.querySelector<HTMLElement>("#tnew")!.onclick = () => { d.remove(); fresh(n); };
      d.querySelector<HTMLElement>("#tfin")!.onclick = () => { d.remove(); pick(n); };
      d.querySelector<HTMLElement>("#tback")!.onclick = () => d.remove();
      return;
    }
    d.remove(); pick(n);
  });
  d.querySelector<HTMLElement>("#tmx")!.onclick = () => d.remove();
}

/** The high-score board, from the main menu. */
export function openHighScores() {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div id="hsbody" class="hsbody"><div class="thint">Loading…</div></div><button class="tbtn2 alt" id="hsx">CLOSE</button>`);
  d.querySelector<HTMLElement>("#hsx")!.onclick = () => d.remove();
  fetchScores().then((rows) => { const box = d.querySelector<HTMLElement>("#hsbody"); if (!box) return; if (!rows) { box.innerHTML = '<div class="thint">The board is only available on the live site.</div>'; return; } if (!rows.length) { box.innerHTML = '<div class="thint">No scores yet. Be the first.</div>'; return; } renderScores(box, rows); if (scoresAreLocal) box.insertAdjacentHTML("beforeend", '<div class="thint" style="margin-top:8px">Scores saved in this browser only.</div>'); });
}

/** The feedback form is shared with the Completions game; notes go to this game's own table. */
export function openFeedback(version: string) { openSharedFeedback({ endpoint: "/api/drill/feedback", version, backupKey: "rcmh2.feedback" }); }
