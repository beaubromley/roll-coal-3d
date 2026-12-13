import { overlay } from "@rcmh2/ui/overlay";
import { renderBoard } from "@rcmh2/ui/board";
import { openFeedback as openSharedFeedback } from "@rcmh2/ui/feedback";

/** Save slots (kept in this browser), plus high scores and feedback (sent to the game's database, kept here as a backup). */
export interface Save { stageNo: number; cost: number; signed: boolean; sig: string; redHits: number; at: number; jobMin?: number; incidents?: number; lastIncDay?: number; morale?: number; log?: string[]; ms?: unknown; phase?: string; troubles?: number[]; star?: boolean }
export interface Score { name: string; cost: number; stages: number; sig: string; at: number; total?: number }

const read = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; } };
const write = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage off */ } };

export const loadSlot = (n: number) => read<Save | null>("pp.slot" + n, null);
export const saveSlot = (n: number, s: Save) => write("pp.slot" + n, s);
export const scores = () => read<Score[]>("pp.scores", []);
/** highest total score wins (older entries without one sort by cost, after the scored ones) */
export async function postScore(s: Score): Promise<boolean> {
  write("pp.scores", [...scores(), s].sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || a.cost - b.cost).slice(0, 20));
  try { return (await fetch("/api/frac/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) })).ok; } catch { return false; }
}
/** everyone's scores; null when the online board is not reachable */
async function onlineScores(): Promise<Score[] | null> {
  try { const r = await fetch("/api/frac/scores"); if (!r.ok) return null; const rows = (await r.json()).scores; return Array.isArray(rows) ? rows : null; } catch { return null; }
}
/** draw the board the way the Drilling game does: rank, name with signature, then stages and score */
function drawBoard(el: HTMLElement, rows: Score[]) {
  renderBoard(el, { title: "TOP HANDS · HIGHEST SCORE WINS", rows, columns: [
    { head: "STAGES", cell: (r) => String(r.stages) },
    { head: "SCORE", key: true, cell: (r) => (r.total !== undefined ? Math.round(r.total).toLocaleString("en-US") + " pts" : "$" + Math.round(r.cost).toLocaleString("en-US")) },
  ] });
}
/** fill an element with the board: this browser's scores right away, then everyone's when they arrive */
export async function showBoard(el: HTMLElement, posted = true) {
  drawBoard(el, scores()); el.insertAdjacentHTML("beforeend", `<div class="thint">Loading the board...</div>`);
  const rows = await onlineScores();
  const note = rows ? (posted ? "" : "Your score did not reach the online board.") : "The online board is not reachable. These are this browser's scores.";
  drawBoard(el, rows ?? scores()); if (note) el.insertAdjacentHTML("beforeend", `<div class="thint">${note}</div>`);
}

export function openHighScores() {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div class="hsbody"></div><button class="tbtn2 alt" id="hsx">CLOSE</button>`);
  d.querySelector<HTMLElement>("#hsx")!.onclick = () => d.remove();
  void showBoard(d.querySelector<HTMLElement>(".hsbody")!);
}

/** The feedback form is shared with the Drilling game; notes go to this game's own table. */
export function openFeedback() { openSharedFeedback({ endpoint: "/api/frac/feedback", version: "floyd-3d", backupKey: "pp.feedback" }); }
