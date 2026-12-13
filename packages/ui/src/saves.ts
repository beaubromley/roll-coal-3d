/** What each game has saved, read straight from browser storage so the hub can show it without loading the game. */
import type { GameId } from "./gear";

export interface SaveInfo { slot: number; at: number; line: string; beaten: boolean }
const readJson = (k: string): any => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };

/** every slot that has a save, newest first */
export function saves(game: GameId): SaveInfo[] {
  const out: SaveInfo[] = [];
  for (const n of [1, 2, 3]) {
    if (game === "drill") {
      const d = readJson(n === 1 ? "rcmh2.save.v1" : "rcmh2.save.v1." + n); if (!d) continue;
      const day = Math.floor((6 * 60 + 5 + (d.s?.t ?? 0)) / 1440) + 1, ft = Math.round(d.s?.depth ?? 0);
      out.push({ slot: n, at: d.at ?? 0, beaten: !!d.beaten, line: `Day ${day} · ${ft.toLocaleString("en-US")} ft${d.beaten ? " · beaten" + (d.grade ? " (" + d.grade + ")" : "") : ""}` });
    } else {
      const d = readJson("pp.slot" + n); if (!d) continue;
      out.push({ slot: n, at: d.at ?? 0, beaten: false, line: d.star ? "Finished" : d.phase === "volcano" ? "The finale" : d.phase === "after" ? "Free roam" : `Stage ${Math.min(d.stageNo ?? 1, 2)} of 2` });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}
/** the save "Continue" would open: the newest one that is not already finished */
export const latestSave = (game: GameId) => saves(game).find((s) => !s.beaten) ?? null;
