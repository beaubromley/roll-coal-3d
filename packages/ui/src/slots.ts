/** The save-slot screen both games use. Every slot shows both halves of its career. */
import { overlay } from "./overlay";
import { SLOTS, currentSlot, eraseSlot, restartInto, takeRestart, drillSaveKey, fracSaveKey } from "./career";
import { saves } from "./saves";
import { GAME_NAME, type GameId } from "./gear";

export interface SlotChoice {
  game: GameId;
  mode: "new" | "continue";
  /** start playing in slot n: `cont` loads this game's save there, otherwise a fresh one */
  start(n: number, cont: boolean): void;
}

const line = (game: GameId, n: number) => saves(game).find((s) => s.slot === n);

/** play slot n, reloading first if it is a different career from the one in hand (or has just been wiped) */
function go(o: SlotChoice, n: number, cont: boolean, wiped = false) {
  if (n !== currentSlot() || wiped) restartInto(o.game, n, cont); else o.start(n, cont);
}

export function openSlots(o: SlotChoice) {
  const other: GameId = o.game === "drill" ? "frac" : "drill";
  const rows = SLOTS.map((n) => {
    const d = line("drill", n), f = line("frac", n), at = Math.max(d?.at ?? 0, f?.at ?? 0);
    const label = d || f
      ? `<em>${GAME_NAME.drill}: ${d?.line ?? "not started"}</em><em>${GAME_NAME.frac}: ${f?.line ?? "not started"}</em>${at ? `<small>${new Date(at).toLocaleDateString([], { month: "short", day: "numeric" })}</small>` : ""}`
      : "empty";
    const off = o.mode === "continue" && !line(o.game, n);
    return `<button class="tslot" data-n="${n}" ${off ? "disabled" : ""}><b>SLOT ${n}</b><span>${label}</span></button>`;
  }).join("");
  const hint = o.mode === "new" ? `One slot holds both games and everything you unlock. An empty slot starts with nothing.` : "";
  const d = overlay(`<div class="ttitle">${o.mode === "new" ? "START NEW: PICK A SLOT" : "CONTINUE: PICK A SAVE"}</div>${rows}<div class="thint">${hint}</div><button class="tbtn2 alt" id="tmx">CLOSE</button>`);
  d.querySelector<HTMLElement>("#tmx")!.onclick = () => d.remove();
  d.querySelectorAll<HTMLButtonElement>(".tslot").forEach((b) => (b.onclick = () => {
    const n = Number(b.dataset.n), mine = line(o.game, n), theirs = line(other, n);
    if (o.mode === "continue") { d.remove(); go(o, n, true); return; }
    if (!mine && !theirs) { d.remove(); go(o, n, false, eraseSlot(n)); return; }   // a brand new career, with nothing carried into it
    if (!mine) { d.remove(); go(o, n, false); return; }                                   // add this game to the career that is there
    d.querySelector(".tbox")!.innerHTML = `<div class="ttitle">SLOT ${n} IS IN USE</div>
      <button class="tbtn2" id="tkeep">RESTART ${GAME_NAME[o.game].toUpperCase()} (keep unlocks)</button>
      <button class="tbtn2 alt" id="twipe">ERASE THE SLOT</button>
      <div class="thint">Erasing removes both games in this slot and everything they unlocked.</div>
      <button class="tbtn2 alt" id="tback">BACK</button>`;
    d.querySelector<HTMLElement>("#tback")!.onclick = () => { d.remove(); openSlots(o); };
    d.querySelector<HTMLElement>("#tkeep")!.onclick = () => { d.remove(); if (o.game === "frac") { try { localStorage.removeItem(fracSaveKey(n)); } catch { /* storage off */ } } go(o, n, false); };
    d.querySelector<HTMLElement>("#twipe")!.onclick = () => { d.remove(); go(o, n, false, eraseSlot(n)); };
  }));
}

/** if the page reloaded to switch careers, ask for the click that starts it (a browser only gives sound and the mouse after one) */
export function resumeRestart(game: GameId, start: (n: number, cont: boolean) => void) {
  const a = takeRestart(game); if (!a) return;
  if (a.cont && !localStorage.getItem(game === "drill" ? drillSaveKey(a.n) : fracSaveKey(a.n))) return;
  const d = overlay(`<div class="ttitle">SLOT ${a.n}</div><button class="tbtn2" id="tgo">${a.cont ? "CONTINUE" : "START"}</button>`);
  const btn = d.querySelector<HTMLButtonElement>("#tgo")!;
  btn.onclick = () => { d.remove(); start(a.n, a.cont); };
  btn.focus();
}
